import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { endorseReel, HttpError } from '../src/services/endorse.js';

/** In-memory fakes that mimic the Mongo semantics we rely on. */
function makeFakes() {
  const reels = new Map();
  const sigs = new Set();
  const q = v => ({ lean: async () => v });
  const Reel = {
    exists: async ({ _id }) => (reels.has(String(_id)) ? { _id } : null),
    findById: id => q(reels.has(String(id)) ? { _id: id, endorsements: reels.get(String(id)) } : null),
    findByIdAndUpdate: (id, upd) => {
      if (!reels.has(String(id))) return q(null);
      reels.set(String(id), reels.get(String(id)) + upd.$inc.endorsements);
      return q({ _id: id, endorsements: reels.get(String(id)) });
    }
  };
  const AppealSignature = {
    create: async ({ reelId, voterHash }) => {
      const k = `${reelId}:${voterHash}`;
      if (sigs.has(k)) throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
      sigs.add(k);
      return { _id: k };
    },
    deleteOne: async ({ _id }) => sigs.delete(_id)
  };
  return { Reel, AppealSignature, reels, sigs };
}

test('first endorse increments, duplicate returns 409 without double count', async () => {
  const f = makeFakes();
  const id = new mongoose.Types.ObjectId().toString();
  f.reels.set(id, 0);
  const r1 = await endorseReel(f, id, 'voter_abc123');
  assert.equal(r1.endorsements, 1);
  await assert.rejects(endorseReel(f, id, 'voter_abc123'), err => {
    assert.ok(err instanceof HttpError);
    assert.equal(err.status, 409);
    assert.equal(err.extra.endorsements, 1);
    return true;
  });
  assert.equal(f.reels.get(id), 1);
});

test('concurrent duplicate requests count exactly once', async () => {
  const f = makeFakes();
  const id = new mongoose.Types.ObjectId().toString();
  f.reels.set(id, 0);
  const results = await Promise.allSettled(
    Array.from({ length: 10 }, () => endorseReel(f, id, 'same_voter_1'))
  );
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(results.filter(r => r.reason?.status === 409).length, 9);
  assert.equal(f.reels.get(id), 1);
});

test('different voters each count', async () => {
  const f = makeFakes();
  const id = new mongoose.Types.ObjectId().toString();
  f.reels.set(id, 0);
  for (let i = 0; i < 5; i++) await endorseReel(f, id, `voter_${i}xxxxx`);
  assert.equal(f.reels.get(id), 5);
});

test('validation: bad id → 400, bad voter → 400, missing reel → 404', async () => {
  const f = makeFakes();
  await assert.rejects(endorseReel(f, 'nope', 'voter_abc123'), { status: 400, code: 'INVALID_ID' });
  const id = new mongoose.Types.ObjectId().toString();
  await assert.rejects(endorseReel(f, id, 'x'), { status: 400, code: 'INVALID_VOTER' });
  await assert.rejects(endorseReel(f, id, 'voter_abc123'), { status: 404 });
});
