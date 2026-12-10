import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { createChatRouter } from './routes/chat.js';
import { HttpError } from './lib/errors.js';
import { verifyFirebaseToken } from './middleware/verifyFirebaseToken.js';

export function createApp({ verify = verifyFirebaseToken, pusher, realtimeMode = 'changestream' } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind Render/Railway proxy
  app.use(helmet());
  app.use(
    cors({
      origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map(s => s.trim()),
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST']
    })
  );
  app.use(express.json({ limit: '8kb' }));
  app.use(express.urlencoded({ extended: false, limit: '2kb' })); // Pusher default auth encoding

  app.get('/healthz', (_req, res) =>
    res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down', realtimeMode })
  );
  app.use('/api/v3', createChatRouter({ verify, pusher, realtimeMode }));

  app.use((_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'Route not found')));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Malformed JSON' } });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'TOO_LARGE', message: 'Payload too large' } });
    }
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal server error' } });
  });
  return app;
}
