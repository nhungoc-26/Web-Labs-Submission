import { z } from 'zod';
import { env } from './env';
import { PostSchema, type Post } from './schemas';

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

export type { Post };
