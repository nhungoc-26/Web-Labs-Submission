import { Router } from 'express';
import multer from 'multer';
import type { RequestHandler } from 'express';
import { requireUser } from '../middleware/auth.js';
import { sniffImageMime } from '../lib/magic.js';
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, SignRequestSchema, type AllowedMime } from '../lib/schemas.js';
import type { StorageSigner } from '../lib/storage.js';

export interface AvatarStore {
  put(bytes: Buffer, contentType: AllowedMime, ownerUid: string): Promise<string>;
}

export function mediaRouter(deps: { auth: RequestHandler; signer: StorageSigner; avatarStore?: AvatarStore }) {
  const router = Router();

  // Sprint 2 – POST /api/v2/media/sign : Firebase-authenticated, Zod-validated, ≤300s URL.
  // No try/catch: Express 5 forwards rejected promises (incl. ZodError) to the error middleware.
  router.post('/sign', deps.auth, async (req, res) => {
    const user = requireUser(req);
    const input = SignRequestSchema.parse(req.body);
    res.status(201).json(await deps.signer.sign(input, user.uid));
  });

  // Exercise 1.2 – small avatar proxied in memory with multer ≥2.x (GHSA-qvfw-j98x-7q72 patched).
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 0, parts: 2 },
    fileFilter: (_req, file, cb) => cb(null, (ALLOWED_MIME as readonly string[]).includes(file.mimetype)),
  });

  router.post('/avatar', deps.auth, upload.single('avatar'), async (req, res) => {
    const user = requireUser(req);
    if (!req.file) {
      res.status(400).json({ error: 'Expected one JPEG/PNG/WebP file in field "avatar"' });
      return;
    }
    const realType = sniffImageMime(req.file.buffer);
    if (!realType || realType !== req.file.mimetype) {
      res.status(400).json({ error: 'File content does not match an allowed image type' });
      return;
    }
    if (!deps.avatarStore) {
      res.status(501).json({ error: 'Avatar storage not configured' });
      return;
    }
    res.status(201).json({ mediaUrl: await deps.avatarStore.put(req.file.buffer, realType, user.uid) });
  });

  return router;
}
