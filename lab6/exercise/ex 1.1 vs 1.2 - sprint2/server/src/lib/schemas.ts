import { z } from 'zod';

export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedMime = (typeof ALLOWED_MIME)[number];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB
export const PRESIGN_TTL_SECONDS = 300; // ≤ 300s per Exercise 1.2

export const SignRequestSchema = z.object({
  contentType: z.enum(ALLOWED_MIME, { error: 'Unsupported MIME type' }),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES, { error: 'File exceeds 5MB' }),
});
export type SignRequest = z.infer<typeof SignRequestSchema>;

export const CreatePostSchema = z.object({
  caption: z.string().trim().min(1).max(2000),
  mediaUrl: z.url({ protocol: /^https$/ }).nullish(),
});

export const ListPostsQuerySchema = z.object({
  before: z.iso.datetime().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
