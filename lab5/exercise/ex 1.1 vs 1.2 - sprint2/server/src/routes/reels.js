import { Router } from 'express';
import mongoose from 'mongoose';
import { Reel } from '../models/Reel.js';

export const router = Router();

// :id sai định dạng -> 400 thay vì để CastError thành 500
function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid reel id' });
  }
  next();
}

// GET /api/v2/reels – danh sách mới nhất (lọc ?player=Himass|TanVuu)
router.get('/api/v2/reels', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const filter = req.query.player ? { player: String(req.query.player) } : {};
  const reels = await Reel.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
  res.json(reels);
});

// GET /api/v2/reels/:id
router.get('/api/v2/reels/:id', validateId, async (req, res) => {
  const reel = await Reel.findById(req.params.id).lean();
  if (!reel) return res.status(404).json({ error: 'Reel not found' });
  res.json(reel);
});

// POST /api/v2/reels – chỉ nhận field cho phép (client không được tự đặt endorsements)
router.post('/api/v2/reels', async (req, res) => {
  const { player, handle, map, caption, song, videoUrl } = req.body ?? {};
  const reel = await Reel.create({ player, handle, map, caption, song, videoUrl });
  res.status(201).json(reel);
});

// ============================================================
// PATCH /api/v2/reels/:id/endorse  – bộ đếm kiến nghị NGUYÊN TỬ
// ❌ Bản cũ: const r = await Reel.findById(id); r.likes++; await r.save();
//    -> 2 request cùng đọc 10, cùng ghi 11 => mất 1 chữ ký (race condition).
// ✅ $inc được MongoDB thực hiện nguyên tử trong 1 lệnh duy nhất.
// ============================================================
router.patch('/api/v2/reels/:id/endorse', validateId, async (req, res, next) => {
  try {
    const updated = await Reel.findByIdAndUpdate(
      req.params.id,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Reel not found' });
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});
