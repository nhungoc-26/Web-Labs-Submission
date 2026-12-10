import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/verifyFirebaseToken.js';
import { publishChange, startRoomChangeStreams, roomPipeline } from '../src/realtime/changeStreams.js';
import { cleanMessageText } from '../src/lib/sanitize.js';

const GOOD = 'aaa.bbb.ccc';
const verify = createVerifyFirebaseToken({
  verifyIdToken: async token => {
    if (token !== GOOD) throw Object.assign(new Error('bad'), { code: 'auth/argument-error' });
    return { uid: 'u1', name: 'Tester', email: 't@example.com' };
  }
});
const triggered = [];
const fakePusher = {
  trigger: async (...args) => triggered.push(args),
  authorizeChannel: (socketId, channel) => ({ auth: `key:${socketId}:${channel}` })
};
const app = createApp({ verify, pusher: fakePusher });

test('verifyFirebaseToken: missing token → 401', async () => {
  const r = await request(app).get('/api/v3/rooms');
  assert.equal(r.status, 401);
  assert.equal(r.body.error.code, 'NO_TOKEN');
  assert.match(r.headers['www-authenticate'], /Bearer/);
});

test('verifyFirebaseToken: malformed / invalid token → 401', async () => {
  assert.equal((await request(app).get('/api/v3/rooms').set('Authorization', 'Basic abc')).status, 401);
  const r = await request(app).get('/api/v3/rooms').set('Authorization', 'Bearer xxx.yyy.zzz');
  assert.equal(r.status, 401);
  assert.equal(r.body.error.code, 'INVALID_TOKEN');
});

test('verifyFirebaseToken: valid token → 200 + rooms', async () => {
  const r = await request(app).get('/api/v3/rooms').set('Authorization', `Bearer ${GOOD}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.data.map(x => x.slug), ['community-appeal-hub', 'hen-ho-nhung-khong-yeu']);
  const me = await request(app).get('/api/v3/me').set('Authorization', `Bearer ${GOOD}`);
  assert.equal(me.body.data.uid, 'u1');
});

test('unknown room → 404 (behind auth)', async () => {
  const r = await request(app).get('/api/v3/rooms/nope/messages').set('Authorization', `Bearer ${GOOD}`);
  assert.equal(r.status, 404);
});

test('pusher auth: only known private room channels, only signed-in users', async () => {
  const anon = await request(app).post('/api/v3/pusher/auth').send({ socket_id: '123.456', channel_name: 'private-room-community-appeal-hub' });
  assert.equal(anon.status, 401);
  const ok = await request(app)
    .post('/api/v3/pusher/auth')
    .set('Authorization', `Bearer ${GOOD}`)
    .type('form')
    .send({ socket_id: '123.456', channel_name: 'private-room-community-appeal-hub' });
  assert.equal(ok.status, 200);
  assert.match(ok.body.auth, /private-room-community-appeal-hub/);
  const bad = await request(app)
    .post('/api/v3/pusher/auth')
    .set('Authorization', `Bearer ${GOOD}`)
    .send({ socket_id: '123.456', channel_name: 'private-room-admin' });
  assert.equal(bad.status, 403);
});

test('publishChange routes inserts to the room channel only', async () => {
  triggered.length = 0;
  const doc = { _id: 'x1', room: 'hen-ho-nhung-khong-yeu', text: 'hi', author: { uid: 'u', name: 'n' }, createdAt: new Date() };
  assert.equal(await publishChange(fakePusher, { operationType: 'insert', fullDocument: doc }), true);
  assert.equal(await publishChange(fakePusher, { operationType: 'delete' }), false);
  assert.equal(await publishChange(fakePusher, { operationType: 'insert', fullDocument: { ...doc, room: 'evil' } }), false);
  assert.equal(triggered.length, 1);
  assert.equal(triggered[0][0], 'private-room-hen-ho-nhung-khong-yeu');
  assert.equal(triggered[0][1], 'message:new');
});

test('change streams: one scoped stream per room, resume token reused after error', async () => {
  const opened = [];
  const Message = {
    watch(pipeline, options) {
      const s = new EventEmitter();
      s.close = async () => {};
      opened.push({ pipeline, options, s });
      return s;
    }
  };
  const quiet = { error() {}, info() {} };
  const stop = startRoomChangeStreams({ Message, pusher: fakePusher, logger: quiet });
  assert.equal(opened.length, 2);
  assert.deepEqual(opened[0].pipeline, roomPipeline('community-appeal-hub'));
  assert.equal(opened[0].pipeline[0].$match['fullDocument.room'], 'community-appeal-hub');

  opened[0].s.emit('change', {
    _id: { _data: 'TOKEN1' },
    operationType: 'insert',
    fullDocument: { _id: 'm', room: 'community-appeal-hub', text: 't', author: { uid: 'u', name: 'n' }, createdAt: new Date() }
  });
  opened[0].s.emit('error', new Error('network'));
  await new Promise(r => setTimeout(r, 600));
  assert.equal(opened.length, 3);
  assert.deepEqual(opened[2].options, { resumeAfter: { _data: 'TOKEN1' } });
  await stop();
});

test('cleanMessageText strips invisibles, keeps Vietnamese', () => {
  assert.equal(cleanMessageText('  Xin​ chào‮  bạn \n\n\n\n ok '), 'Xin chào bạn \n\n ok');
});
