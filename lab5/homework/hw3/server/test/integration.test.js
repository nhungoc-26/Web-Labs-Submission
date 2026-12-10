/**
 * Real MongoDB replica set (in-memory) → real Change Streams → fake Pusher.
 * Skips automatically when mongodb-memory-server cannot download mongod.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

let rs, app, stop, skipReason = null;
const events = [];
const pusher = { trigger: async (c, e, d) => events.push({ c, e, d }), authorizeChannel: () => ({}) };

before(async () => {
  try {
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await mongoose.connect(rs.getUri());
    const { Message } = await import('../src/models/Message.js');
    await Message.syncIndexes();
    const { startRoomChangeStreams } = await import('../src/realtime/changeStreams.js');
    const { createApp } = await import('../src/app.js');
    const { createVerifyFirebaseToken } = await import('../src/middleware/verifyFirebaseToken.js');
    stop = startRoomChangeStreams({ Message, pusher, logger: { error() {}, info() {} } });
    const verify = createVerifyFirebaseToken({ verifyIdToken: async () => ({ uid: 'u1', name: 'Tester' }) });
    app = createApp({ verify, pusher, realtimeMode: 'changestream' });
    await new Promise(r => setTimeout(r, 500));
  } catch (e) {
    skipReason = `MongoDB unavailable: ${e.message}`;
  }
});

after(async () => {
  await stop?.();
  await mongoose.disconnect().catch(() => {});
  await rs?.stop();
});

test('POST message → change stream → Pusher on the right room channel; retry is idempotent', async t => {
  if (skipReason) return t.skip(skipReason);
  const auth = { Authorization: 'Bearer a.b.c' };
  const r = await request(app).post('/api/v3/rooms/community-appeal-hub/messages').set(auth).send({ text: 'Xin chào', clientId: 'client_0001' });
  assert.equal(r.status, 201);
  const retry = await request(app).post('/api/v3/rooms/community-appeal-hub/messages').set(auth).send({ text: 'Xin chào', clientId: 'client_0001' });
  assert.equal(retry.status, 200);
  assert.equal(retry.body.data._id, r.body.data._id);

  await new Promise(res => setTimeout(res, 800));
  assert.equal(events.length, 1);
  assert.equal(events[0].c, 'private-room-community-appeal-hub');

  for (let i = 0; i < 35; i++) {
    await request(app).post('/api/v3/rooms/hen-ho-nhung-khong-yeu/messages').set(auth).send({ text: `m${i}` });
  }
  const page = await request(app).get('/api/v3/rooms/hen-ho-nhung-khong-yeu/messages?limit=20').set(auth);
  assert.equal(page.body.data.length, 20);
  assert.equal(page.body.hasMore, true);
  const older = await request(app).get(`/api/v3/rooms/hen-ho-nhung-khong-yeu/messages?limit=20&before=${page.body.nextCursor}`).set(auth);
  assert.equal(older.body.data.length, 15);
});
