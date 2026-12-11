import { Router, type RequestHandler } from 'express';
import { isValidObjectId } from 'mongoose';
import { requireUser } from '../middleware/auth.js';
import { CreatePostSchema, ListPostsQuerySchema } from '../lib/schemas.js';
import type { Realtime } from '../lib/realtime.js';
import { PostModel, toPostDTO } from '../models/Post.js';

export function postsRouter(deps: { auth: RequestHandler; realtime: Realtime; mediaHosts: string[] }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const { before, limit } = ListPostsQuerySchema.parse(req.query);
    const docs = await PostModel.find(before ? { createdAt: { $lt: new Date(before) } } : {})
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .exec();
    res.json({ posts: docs.map(toPostDTO) });
  });

  // Sprint 2 – state persistence: only the immutable CDN URL + metadata reach MongoDB.
  router.post('/', deps.auth, async (req, res) => {
    const user = requireUser(req);
    const { caption, mediaUrl } = CreatePostSchema.parse(req.body);
    if (mediaUrl && !deps.mediaHosts.includes(new URL(mediaUrl).host)) {
      res.status(400).json({ error: 'mediaUrl must point to the configured media CDN' });
      return;
    }
    const doc = await PostModel.create({ authorUid: user.uid, authorName: user.name, caption, mediaUrl: mediaUrl ?? null });
    const dto = toPostDTO(doc);
    await deps.realtime.postCreated(dto);
    res.status(201).json({ post: dto });
  });

  const toggle = (field: 'likes' | 'verifiedBy', moderatorOnly: boolean): RequestHandler => async (req, res) => {
    const user = requireUser(req);
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid post id' });
      return;
    }
    if (moderatorOnly && !user.moderator) {
      res.status(403).json({ error: 'Moderator role required' });
      return;
    }
    const existing = await PostModel.findById(id).select(field).lean().exec();
    if (!existing) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const has = existing[field].includes(user.uid);
    const doc = await PostModel.findByIdAndUpdate(id, has ? { $pull: { [field]: user.uid } } : { $addToSet: { [field]: user.uid } }, { returnDocument: 'after' }).exec();
    if (!doc) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    const dto = toPostDTO(doc);
    await deps.realtime.postUpdated(dto);
    res.json({ post: dto });
  };

  router.post('/:id/like', deps.auth, toggle('likes', false));
  router.post('/:id/verify', deps.auth, toggle('verifiedBy', true));

  return router;
}
