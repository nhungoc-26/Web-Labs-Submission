import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { Env } from './env.js';
import { requireFirebaseAuth, type TokenVerifier } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import type { Realtime } from './lib/realtime.js';
import type { StorageSigner } from './lib/storage.js';
import { mediaRouter, type AvatarStore } from './routes/media.js';
import { postsRouter } from './routes/posts.js';

export interface AppDeps {
  env: Env;
  verifyToken: TokenVerifier;
  signer: StorageSigner;
  realtime: Realtime;
  avatarStore?: AvatarStore;
}

/** Pure factory (no listen, no DB connect) so supertest can drive it with fakes. */
export function createApp({ env, verifyToken, signer, realtime, avatarStore }: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(','), credentials: false }));
  app.use(express.json({ limit: '16kb' })); // JSON metadata only – binaries never pass through here

  const auth = requireFirebaseAuth(verifyToken);
  const mediaHosts = [new URL(env.R2_PUBLIC_BASE_URL).host, 'res.cloudinary.com'];

  app.get('/healthz', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api/v2/media', mediaRouter({ auth, signer, ...(avatarStore ? { avatarStore } : {}) }));
  app.use('/api/v2/posts', postsRouter({ auth, realtime, mediaHosts }));
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });
  app.use(errorHandler);
  return app;
}
