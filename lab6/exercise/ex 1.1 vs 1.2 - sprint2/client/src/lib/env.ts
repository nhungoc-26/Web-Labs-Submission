import { z } from 'zod';

// Exercise 0.1 – secret isolation: configuration comes only from VITE_* env vars, validated at boot.
const EnvSchema = z.object({
  VITE_FIREBASE_API_KEY: z.string().default(''),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().default(''),
  VITE_FIREBASE_PROJECT_ID: z.string().default(''),
  VITE_FIREBASE_APP_ID: z.string().default(''),
  VITE_PUSHER_KEY: z.string().default(''),
  VITE_PUSHER_CLUSTER: z.string().default('ap1'),
  VITE_API_BASE: z.string().default(''),
});

export const env = EnvSchema.parse(import.meta.env);
export const firebaseConfigured = env.VITE_FIREBASE_API_KEY !== '' && env.VITE_FIREBASE_PROJECT_ID !== '';
