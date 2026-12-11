import { z } from 'zod';

// Exercise 0.1 – strict TS types derived from Zod runtime schemas (single source of truth).
export const CredentialsSchema = z.object({
  email: z.email('Email không hợp lệ'),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự'),
});
export type Credentials = z.infer<typeof CredentialsSchema>;

export const RegistrationSchema = CredentialsSchema.extend({
  username: z
    .string()
    .trim()
    .min(3, 'Username tối thiểu 3 ký tự')
    .max(24, 'Username tối đa 24 ký tự')
    .regex(/^[a-zA-Z0-9_]+$/, 'Chỉ dùng chữ, số và dấu _'),
});
export type Registration = z.infer<typeof RegistrationSchema>;

// Mirrors ../server/src/lib/schemas.ts – the server re-validates everything.
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedMime = (typeof ALLOWED_MIME)[number];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const PostSchema = z.object({
  _id: z.string(),
  authorUid: z.string(),
  authorName: z.string(),
  caption: z.string(),
  mediaUrl: z.string().nullable().optional(),
  likes: z.array(z.string()).default([]),
  verifiedBy: z.array(z.string()).default([]),
  createdAt: z.string(),
});
export type Post = z.infer<typeof PostSchema>;

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function toFieldErrors<T>(error: z.ZodError<T>): FieldErrors<T> {
  const out: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof T | undefined;
    if (key !== undefined && out[key] === undefined) out[key] = issue.message;
  }
  return out;
}
