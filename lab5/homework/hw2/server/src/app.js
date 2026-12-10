import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { reelsRouter } from './routes/reels.js';
import { agentToolsRouter } from './routes/agentTools.js';
import { HttpError } from './services/endorse.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(','),
      allowedHeaders: ['Content-Type', 'X-Voter-Id'],
      methods: ['GET', 'PATCH', 'POST']
    })
  );
  app.use(express.json({ limit: '16kb' }));

  app.get('/healthz', (_req, res) =>
    res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down' })
  );
  app.use('/api/v2', reelsRouter);
  app.use('/api/v2', agentToolsRouter);

  app.use((_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'Route not found')));

  // Express 5 forwards rejected promises from async handlers here automatically.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message }, ...err.extra });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Malformed JSON body' } });
    }
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal server error' } });
  });
  return app;
}
