import { Router } from 'express';
import { Message, ORIGINS } from '../models/Message.js';
import { ROOMS, ROOM_IDS } from '../rooms.js';
import { rateLimitByUser } from '../middleware/rateLimit.js';

export function createMessagesRouter({ requireAuth }) {
  const router = Router();
  const rateLimit = rateLimitByUser({ limit: 20, windowMs: 60_000 });

  function validateRoom(req, res, next) {
    if (!ROOM_IDS.includes(req.params.roomId)) {
      return res.status(404).json({ error: 'Room not found' });
    }
    next();
  }

  // GET /api/rooms – danh sách phòng (public)
  router.get('/api/rooms', (req, res) => {
    res.json(ROOMS);
  });

  // GET /api/rooms/:roomId/messages – 50 tin gần nhất, cũ -> mới
  router.get('/api/rooms/:roomId/messages', requireAuth, validateRoom, async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const docs = await Message.find({ roomId: req.params.roomId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    res.json(docs.reverse());
  });

  // POST /api/rooms/:roomId/messages
  // Chỉ INSERT vào MongoDB. Việc phát realtime do Change Stream đảm nhận
  // (server/src/changeStream.js) -> 1 nguồn sự thật duy nhất.
  router.post(
    '/api/rooms/:roomId/messages',
    requireAuth,
    validateRoom,
    rateLimit,
    async (req, res) => {
      const { text, origin = 'human' } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'text là bắt buộc' });
      }
      if (!ORIGINS.includes(origin)) {
        return res.status(400).json({ error: 'origin phải là human hoặc agent' });
      }

      const doc = await Message.create({
        roomId: req.params.roomId,
        senderUid: req.user.uid, // từ token đã xác minh
        senderName: req.user.name,
        role: req.user.role,
        origin,
        text,
      });
      res.status(201).json(doc);
    }
  );

  return router;
}
