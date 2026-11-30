import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { router as reelsRouter } from './routes/reels.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (req, res) => {
    res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'up' : 'down' });
  });

  app.use(reelsRouter);

  // 404 cho route không tồn tại
  app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
  });

  // Error handler tập trung.
  // Express 5 tự chuyển lỗi từ async handler (Promise reject) tới đây,
  // không còn cảnh crash process vì unhandled rejection như Express 4.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        error: 'Validation failed',
        details: Object.fromEntries(
          Object.entries(err.errors).map(([k, v]) => [k, v.message])
        ),
      });
    }
    if (err instanceof mongoose.Error.CastError) {
      return res.status(400).json({ error: `Invalid ${err.path}` });
    }
    if (err instanceof mongoose.Error.StrictModeError) {
      return res.status(400).json({ error: `Unknown field: ${err.path}` });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON body' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
