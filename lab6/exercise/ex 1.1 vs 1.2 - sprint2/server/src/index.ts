import mongoose from 'mongoose';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';
import { createApp } from './app.js';
import { loadEnv } from './env.js';
import { createFirebaseVerifier } from './lib/firebaseAdmin.js';
import { createRealtime } from './lib/realtime.js';
import { createSigner } from './lib/storage.js';
import type { AvatarStore } from './routes/media.js';

const env = loadEnv();

// Exercise 1.2 – Mongoose 8+ (we ship 9 because Mongoose 8 bundles a mongodb driver with open
// advisories): promise API only, no callbacks, useNewUrlParser/useUnifiedTopology are gone.
await mongoose.connect(env.MONGODB_URI);
await mongoose.syncIndexes();

const avatarStore: AvatarStore | undefined =
  env.STORAGE_PROVIDER === 'r2' && env.R2_ACCESS_KEY_ID
    ? (() => {
        const s3 = new S3Client({
          region: 'auto',
          endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
        });
        return {
          async put(bytes, contentType, uid) {
            const key = `avatars/${uid}/${randomUUID()}`;
            await s3.send(new PutObjectCommand({ Bucket: env.R2_BUCKET, Key: key, Body: bytes, ContentType: contentType }));
            return `${env.R2_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`;
          },
        } satisfies AvatarStore;
      })()
    : undefined;

const app = createApp({
  env,
  verifyToken: createFirebaseVerifier(env),
  signer: createSigner(env),
  realtime: createRealtime(env),
  ...(avatarStore ? { avatarStore } : {}),
});

const server = app.listen(env.PORT, env.HOST, () => {
  console.warn(`[api] listening on http://${env.HOST}:${env.PORT}`);
});

const shutdown = async () => {
  server.close();
  await mongoose.disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
