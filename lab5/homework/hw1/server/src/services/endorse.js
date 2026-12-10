import crypto from 'node:crypto';
import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const VOTER_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;

/** sha256(salt + voterId) — the raw voter id is never stored. */
export function hashVoter(voterId, salt = process.env.VOTER_SALT || 'dev-only-salt') {
  return crypto.createHash('sha256').update(`${salt}:${voterId}`).digest('hex');
}

/**
 * Idempotent atomic endorse.
 *  1. Insert AppealSignature — the unique index {reelId, voterHash} rejects duplicates (E11000 → 409).
 *  2. Atomic $inc on the reel counter (single-document atomic op, no read-modify-write race).
 *  3. If the reel vanished between steps, compensate by deleting the signature (→ 404).
 *
 * Models are injected so the flow can be unit-tested without a database.
 */
export async function endorseReel({ Reel, AppealSignature }, reelId, voterId) {
  if (!mongoose.isValidObjectId(reelId)) {
    throw new HttpError(400, 'INVALID_ID', 'Reel id is not a valid ObjectId');
  }
  if (typeof voterId !== 'string' || !VOTER_ID_RE.test(voterId)) {
    throw new HttpError(400, 'INVALID_VOTER', 'X-Voter-Id header must be 8-128 chars [A-Za-z0-9_-]');
  }

  const exists = await Reel.exists({ _id: reelId });
  if (!exists) throw new HttpError(404, 'NOT_FOUND', 'Reel not found');

  const voterHash = hashVoter(voterId);
  let signature;
  try {
    signature = await AppealSignature.create({ reelId, voterHash });
  } catch (err) {
    if (err && err.code === 11000) {
      const current = await Reel.findById(reelId, { endorsements: 1 }).lean();
      throw new HttpError(409, 'ALREADY_ENDORSED', 'This voter already endorsed this reel', {
        endorsements: current?.endorsements ?? null,
        endorsed: true
      });
    }
    throw err;
  }

  const updated = await Reel.findByIdAndUpdate(
    reelId,
    { $inc: { endorsements: 1 } },
    { new: true, projection: { endorsements: 1 } }
  ).lean();

  if (!updated) {
    await AppealSignature.deleteOne({ _id: signature._id });
    throw new HttpError(404, 'NOT_FOUND', 'Reel not found');
  }

  return { reelId: String(updated._id), endorsements: updated.endorsements, endorsed: true };
}
