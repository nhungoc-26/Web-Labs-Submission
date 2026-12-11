import { z } from 'zod';
import { env } from './env';
import { PostSchema, type AllowedMime, type Post } from './schemas';

const base = env.VITE_API_BASE;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, schema: z.ZodType<T>, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const res = await fetch(`${base}${path}`, {
    ...rest,
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(res.status, body.error ?? res.statusText);
  }
  return schema.parse(await res.json());
}

export const listPosts = (cursor?: string) =>
  request(`/api/v2/posts${cursor ? `?before=${encodeURIComponent(cursor)}` : ''}`, z.object({ posts: z.array(PostSchema) }));

export const createPost = (token: string, input: { caption: string; mediaUrl?: string | null }) =>
  request('/api/v2/posts', z.object({ post: PostSchema }), { method: 'POST', token, body: JSON.stringify(input) });

export const toggleLike = (token: string, postId: string) =>
  request(`/api/v2/posts/${postId}/like`, z.object({ post: PostSchema }), { method: 'POST', token });

export const toggleVerify = (token: string, postId: string) =>
  request(`/api/v2/posts/${postId}/verify`, z.object({ post: PostSchema }), { method: 'POST', token });

// ---- Sprint 2: signed direct upload --------------------------------------------------------

const SignResponseSchema = z.discriminatedUnion('provider', [
  z.object({
    provider: z.literal('r2'),
    method: z.literal('PUT'),
    uploadUrl: z.url(),
    headers: z.record(z.string(), z.string()),
    publicUrl: z.url(),
    expiresIn: z.number().max(300),
  }),
  z.object({
    provider: z.literal('cloudinary'),
    method: z.literal('POST'),
    uploadUrl: z.url(),
    fields: z.record(z.string(), z.string()),
    expiresIn: z.number().max(300),
  }),
]);
export type SignResponse = z.infer<typeof SignResponseSchema>;

export const requestUploadSignature = (token: string, file: { contentType: AllowedMime; size: number }) =>
  request('/api/v2/media/sign', SignResponseSchema, { method: 'POST', token, body: JSON.stringify(file) });

/**
 * Uploads the binary straight to object storage (never through Express) and reports progress.
 * XMLHttpRequest is used because fetch() still has no upload-progress events in browsers.
 * Exercise 0.2 – Cloudinary uses native FormData: the browser computes the multipart boundary.
 */
export function uploadToStorage(sig: SignResponse, file: File, onProgress: (pct: number) => void, signal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(sig.method, sig.uploadUrl);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new Error('Network error while uploading'));
    xhr.onabort = () => reject(new DOMException('Upload aborted', 'AbortError'));
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return reject(new Error(`Storage rejected upload (${xhr.status})`));
      if (sig.provider === 'r2') return resolve(sig.publicUrl);
      const body = JSON.parse(xhr.responseText) as { secure_url?: string };
      return body.secure_url ? resolve(body.secure_url) : reject(new Error('Cloudinary response missing secure_url'));
    };
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });

    if (sig.provider === 'r2') {
      // Content-Type is part of the signature – it MUST match what the server signed.
      for (const [k, v] of Object.entries(sig.headers)) xhr.setRequestHeader(k, v);
      xhr.send(file);
    } else {
      const form = new FormData();
      for (const [k, v] of Object.entries(sig.fields)) form.append(k, v);
      form.append('file', file);
      xhr.send(form); // no manual Content-Type header!
    }
  });
}

export type { Post };
