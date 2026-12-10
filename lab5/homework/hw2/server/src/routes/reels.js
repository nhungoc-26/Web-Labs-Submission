import { Router } from 'express';
import mongoose from 'mongoose';
import { Reel } from '../models/Reel.js';
import { AppealSignature } from '../models/AppealSignature.js';
import { endorseReel, hashVoter, HttpError } from '../services/endorse.js';
import { caseSummary, CLIP_STAGES } from '../data/caseData.js';

export const reelsRouter = Router();

const PLAYERS = new Set(['Himass', 'TanVuu']);
const STAGES = new Set(CLIP_STAGES);

// GET /api/v2/reels?player=Himass&stage=Day%201
reelsRouter.get('/reels', async (req, res) => {
  const filter = {};
  const { player, stage } = req.query;
  if (player !== undefined) {
    if (!PLAYERS.has(player)) throw new HttpError(400, 'INVALID_FILTER', 'Unknown player');
    filter.player = player;
  }
  if (stage !== undefined) {
    if (!STAGES.has(stage)) throw new HttpError(400, 'INVALID_FILTER', 'Unknown stage');
    filter.stage = stage;
  }
  const reels = await Reel.find(filter, { 'telemetry.samples': 0 }).sort({ recordedAt: 1 }).lean();

  // Tell the client which reels this voter already endorsed (for aria-pressed).
  const voterId = req.get('X-Voter-Id');
  let endorsedSet = new Set();
  if (voterId && /^[A-Za-z0-9_-]{8,128}$/.test(voterId) && reels.length) {
    const sigs = await AppealSignature.find(
      { voterHash: hashVoter(voterId), reelId: { $in: reels.map(r => r._id) } },
      { reelId: 1 }
    ).lean();
    endorsedSet = new Set(sigs.map(s => String(s.reelId)));
  }
  res.json({ data: reels.map(r => ({ ...r, endorsedByMe: endorsedSet.has(String(r._id)) })) });
});

reelsRouter.get('/reels/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'INVALID_ID', 'Invalid id');
  const reel = await Reel.findById(req.params.id).lean();
  if (!reel) throw new HttpError(404, 'NOT_FOUND', 'Reel not found');
  res.json({ data: reel });
});

// PATCH /api/v2/reels/:id/endorse  (header X-Voter-Id)
reelsRouter.patch('/reels/:id/endorse', async (req, res) => {
  const result = await endorseReel({ Reel, AppealSignature }, req.params.id, req.get('X-Voter-Id'));
  res.status(200).json({ data: result });
});

reelsRouter.get('/case', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=300').json({ data: caseSummary() });
});
