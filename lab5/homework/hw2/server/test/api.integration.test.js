/**
 * Full HTTP integration test against a real (in-memory) MongoDB.
 * Requires mongodb-memory-server to download a mongod binary on first run;
 * the suite skips itself if that is not possible (e.g. offline CI).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

let mongod;
let app;
let skipReason = null;

before(async () => {
  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await mongoose.connection.syncIndexes();
    const { createApp } = await import('../src/app.js');
    app = createApp();
  } catch (e) {
    skipReason = `MongoDB unavailable: ${e.message}`;
  }
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  await mongod?.stop();
});

test('PATCH /api/v2/reels/:id/endorse is idempotent (200 then 409)', async t => {
  if (skipReason) return t.skip(skipReason);
  const { Reel } = await import('../src/models/Reel.js');
  const { REEL_FIXTURES } = await import('../src/data/reelFixtures.js');
  const reel = await Reel.create(REEL_FIXTURES[0]);

  const ok = await request(app).patch(`/api/v2/reels/${reel._id}/endorse`).set('X-Voter-Id', 'voter_integration_1');
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.endorsements, 1);

  const dup = await request(app).patch(`/api/v2/reels/${reel._id}/endorse`).set('X-Voter-Id', 'voter_integration_1');
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error.code, 'ALREADY_ENDORSED');

  const burst = await Promise.all(
    Array.from({ length: 20 }, () =>
      request(app).patch(`/api/v2/reels/${reel._id}/endorse`).set('X-Voter-Id', 'voter_integration_2')
    )
  );
  assert.equal(burst.filter(r => r.status === 200).length, 1);
  assert.equal((await Reel.findById(reel._id)).endorsements, 2);

  const list = await request(app).get('/api/v2/reels?player=Himass').set('X-Voter-Id', 'voter_integration_1');
  assert.equal(list.status, 200);
  assert.equal(list.body.data.find(r => r._id === String(reel._id)).endorsedByMe, true);
});

test('GET /api/v2/reels rejects unknown filters', async t => {
  if (skipReason) return t.skip(skipReason);
  const r = await request(app).get('/api/v2/reels?player=Nobody');
  assert.equal(r.status, 400);
});

test('appeal draft: preview → commit requires consent + matching token', async t => {
  if (skipReason) return t.skip(skipReason);
  const { Reel } = await import('../src/models/Reel.js');
  const { REEL_FIXTURES } = await import('../src/data/reelFixtures.js');
  const reel = await Reel.create(REEL_FIXTURES[1]);
  const input = {
    player: 'Himass',
    reelIds: [String(reel._id)],
    authorAlias: 'fan_01',
    statement: 'Đề nghị công bố đầy đủ quy định và bằng chứng của giải Asia Stars 2026.'
  };
  const pv = await request(app).post('/api/v2/appeals/preview').send({ input });
  assert.equal(pv.status, 200);

  const noConsent = await request(app).post('/api/v2/appeals/drafts')
    .send({ input, previewToken: pv.body.data.previewToken, origin: 'agent' });
  assert.equal(noConsent.status, 403);

  const tampered = await request(app).post('/api/v2/appeals/drafts').send({
    input: { ...input, statement: input.statement + ' Thêm nội dung khác sau khi xem trước.' },
    previewToken: pv.body.data.previewToken, origin: 'agent',
    consent: { approved: true, method: 'requestUserInteraction' }
  });
  assert.equal(tampered.status, 409);

  const ok = await request(app).post('/api/v2/appeals/drafts').send({
    input, previewToken: pv.body.data.previewToken, origin: 'agent',
    consent: { approved: true, method: 'requestUserInteraction' }
  });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.data.body, pv.body.data.body);
});
