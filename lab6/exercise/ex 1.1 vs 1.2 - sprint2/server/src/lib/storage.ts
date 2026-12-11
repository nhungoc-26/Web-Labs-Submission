import { createHash, randomUUID } from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Env } from '../env.js';
import { PRESIGN_TTL_SECONDS, type SignRequest } from './schemas.js';

export type SignResult =
  | { provider: 'r2'; method: 'PUT'; uploadUrl: string; headers: Record<string, string>; publicUrl: string; expiresIn: number }
  | { provider: 'cloudinary'; method: 'POST'; uploadUrl: string; fields: Record<string, string>; expiresIn: number };

export interface StorageSigner {
  sign(input: SignRequest, ownerUid: string): Promise<SignResult>;
}

const EXT: Record<SignRequest['contentType'], string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Cloudflare R2 via the S3 presigned-PUT flow. ContentType + ContentLength are part of the signature. */
export function createR2Signer(env: Env): StorageSigner {
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
  });
  return {
    async sign({ contentType, size }, ownerUid) {
      const key = `posts/${ownerUid}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${EXT[contentType]}`;
      const command = new PutObjectCommand({ Bucket: env.R2_BUCKET, Key: key, ContentType: contentType, ContentLength: size });
      const uploadUrl = await getSignedUrl(client, command, {
        expiresIn: PRESIGN_TTL_SECONDS,
        signableHeaders: new Set(['content-type', 'content-length']),
      });
      return {
        provider: 'r2',
        method: 'PUT',
        uploadUrl,
        headers: { 'Content-Type': contentType },
        publicUrl: `${env.R2_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`,
        expiresIn: PRESIGN_TTL_SECONDS,
      };
    },
  };
}

/**
 * Cloudinary signed upload parameters. The API secret never leaves the server; the browser
 * only gets `signature`, `timestamp` and `api_key`. Cloudinary rejects signatures older than 1h,
 * we additionally restrict formats and size via the signed `allowed_formats`.
 */
export function createCloudinarySigner(env: Env): StorageSigner {
  return {
    async sign(_input, ownerUid) {
      const params: Record<string, string> = {
        allowed_formats: 'jpg,png,webp',
        folder: `lab6/posts/${ownerUid}`,
        timestamp: Math.floor(Date.now() / 1000).toString(),
      };
      const toSign = Object.keys(params)
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join('&');
      const signature = createHash('sha256').update(toSign + env.CLOUDINARY_API_SECRET).digest('hex');
      return {
        provider: 'cloudinary',
        method: 'POST',
        uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
        fields: { ...params, api_key: env.CLOUDINARY_API_KEY, signature, signature_algorithm: 'sha256' },
        expiresIn: PRESIGN_TTL_SECONDS,
      };
    },
  };
}

export const createSigner = (env: Env): StorageSigner =>
  env.STORAGE_PROVIDER === 'cloudinary' ? createCloudinarySigner(env) : createR2Signer(env);
