import { Router } from 'express';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { Message, toPublicMessage } from '../models/Message.js';
import { ROOMS, isRoom, channelFor } from '../lib/rooms.js';
import { HttpError } from '../lib/errors.js';
import { cleanMessageText } from '../lib/sanitize.js';
import { publishChange } from '../realtime/changeStreams.js';

const CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * @param {{ verify: import('express').RequestHandler, pusher: any, realtimeMode: 'changestream'|'direct' }} deps
 */
export function createChatRouter({ verify, pusher, realtimeMode }) {
  const router = Router();
  router.use(verify); // every chat endpoint requires a valid Firebase ID token

  const sendLimiter = rateLimit({
    windowMs: 10_000,
    limit: 20,
    keyGenerator: req => req.user.uid,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Bạn gửi quá nhanh, thử lại sau ít giây.' } }
  });

  const requireRoom = (req, _res, next) =>
    isRoom(req.params.slug) ? next() : next(new HttpError(404, 'ROOM_NOT_FOUND', 'Room not found'));

  router.get('/me', (req, res) => res.json({ data: req.user }));

  router.get('/rooms', (_req, res) => res.json({ data: ROOMS.map(r => ({ ...r, channel: channelFor(r.slug) })) }));

  // GET /rooms/:slug/messages?limit=30&before=<messageId>
  router.get('/rooms/:slug/messages', requireRoom, async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const filter = { room: req.params.slug };
    if (req.query.before !== undefined) {
      if (!mongoose.isValidObjectId(req.query.before)) throw new HttpError(400, 'BAD_CURSOR', 'Invalid cursor');
      const pivot = await Message.findById(req.query.before, { createdAt: 1 }).lean();
      if (!pivot) throw new HttpError(400, 'BAD_CURSOR', 'Cursor not found');
      filter.$or = [
        { createdAt: { $lt: pivot.createdAt } },
        { createdAt: pivot.createdAt, _id: { $lt: pivot._id } }
      ];
    }
    const docs = await Message.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean();
    const hasMore = docs.length > limit;
    const page = docs.slice(0, limit).reverse().map(toPublicMessage);
    res.json({ data: page, hasMore, nextCursor: hasMore ? page[0]._id : null });
  });

  router.post('/rooms/:slug/messages', requireRoom, sendLimiter, async (req, res) => {
    const text = cleanMessageText(req.body?.text);
    if (!text || text.length > 1000) throw new HttpError(422, 'INVALID_TEXT', 'Tin nhắn phải từ 1 đến 1000 ký tự');
    const clientId = req.body?.clientId;
    if (clientId !== undefined && !CLIENT_ID_RE.test(clientId)) {
      throw new HttpError(422, 'INVALID_CLIENT_ID', 'clientId must be 8-64 chars [A-Za-z0-9_-]');
    }
    const author = { uid: req.user.uid, name: req.user.name.slice(0, 80), photoURL: req.user.photoURL };
    let doc;
    try {
      doc = await Message.create({ room: req.params.slug, text, author, clientId });
    } catch (err) {
      if (err?.code === 11000 && clientId) {
        // Retry of an already-stored send → return the original (idempotent).
        doc = await Message.findOne({ 'author.uid': author.uid, clientId }).lean();
        return res.status(200).json({ data: toPublicMessage(doc) });
      }
      throw err;
    }
    // In changestream mode the DB change stream publishes; direct mode is the local fallback.
    if (realtimeMode === 'direct') {
      await publishChange(pusher, { operationType: 'insert', fullDocument: doc.toObject() }).catch(() => {});
    }
    res.status(201).json({ data: toPublicMessage(doc) });
  });

  // Pusher private-channel authorization: only signed-in users, only known room channels.
  router.post('/pusher/auth', (req, res) => {
    const socketId = req.body?.socket_id;
    const channel = req.body?.channel_name;
    if (typeof socketId !== 'string' || !/^\d+\.\d+$/.test(socketId)) {
      throw new HttpError(400, 'BAD_SOCKET', 'Invalid socket_id');
    }
    const slug = typeof channel === 'string' && channel.startsWith('private-room-') ? channel.slice(13) : null;
    if (!slug || !isRoom(slug)) throw new HttpError(403, 'FORBIDDEN_CHANNEL', 'Channel not allowed');
    res.json(pusher.authorizeChannel(socketId, channel));
  });

  return router;
}
