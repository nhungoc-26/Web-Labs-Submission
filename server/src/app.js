import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { createMessagesRouter } from './routes/messages.js';

export function createApp({ requireAuth, corsOrigin }) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '20kb' }));

  app.get('/health', (req, res) => {
    res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down' });
  });

  app.use(createMessagesRouter({ requireAuth }));

  app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
  });

  // Express 5: lỗi từ async handler tự về đây, không crash process
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof mongoose.Error.ValidationError) {
      const first = Object.values(err.errors)[0];
      return res.status(400).json({ error: first?.message ?? 'Validation failed' });
    }
    if (err instanceof mongoose.Error.StrictModeError) {
      return res.status(400).json({ error: `Unknown field: ${err.path}` });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON body' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Payload too large' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
