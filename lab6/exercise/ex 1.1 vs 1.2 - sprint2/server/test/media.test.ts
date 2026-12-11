import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/env.js';
import { createCloudinarySigner, createR2Signer, type StorageSigner } from '../src/lib/storage.js';
import { sniffImageMime } from '../src/lib/magic.js';

const env = loadEnv({
  NODE_ENV: 'test',
  R2_ACCOUNT_ID: 'acct',
  R2_ACCESS_KEY_ID: 'AKIA_TEST',
  R2_SECRET_ACCESS_KEY: 'test-secret',
  R2_PUBLIC_BASE_URL: 'https://media.example.com',
  CLOUDINARY_CLOUD_NAME: 'demo',
  CLOUDINARY_API_KEY: '123',
  CLOUDINARY_API_SECRET: 'cloud-secret',
});

const verifyToken = vi.fn(async (token: string) => {
  if (token !== 'good-token') throw new Error('bad token');
  return { uid: 'user-1', name: 'tester', moderator: false };
});
const realtime = { postCreated: vi.fn(async () => {}), postUpdated: vi.fn(async () => {}) };

const makeApp = (signer: StorageSigner = createR2Signer(env), avatarStore = { put: vi.fn(async () => 'https://media.example.com/a.png') }) =>
  createApp({ env, verifyToken, signer, realtime, avatarStore });

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const EXE = Buffer.from('MZ\x90\x00 this is not an image');

describe('POST /api/v2/media/sign', () => {
  it('401 without a Bearer token', async () => {
    const res = await request(makeApp()).post('/api/v2/media/sign').send({ contentType: 'image/png', size: 100 });
    expect(res.status).toBe(401);
  });

  it('401 with an invalid token', async () => {
    const res = await request(makeApp()).post('/api/v2/media/sign').set('Authorization', 'Bearer nope').send({ contentType: 'image/png', size: 100 });
    expect(res.status).toBe(401);
  });

  it('400 for payloads over 5MB', async () => {
    const res = await request(makeApp())
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer good-token')
      .send({ contentType: 'image/png', size: 5 * 1024 * 1024 + 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/5MB/);
  });

  it('400 for disallowed MIME types', async () => {
    for (const contentType of ['image/gif', 'application/x-msdownload', 'image/svg+xml']) {
      const res = await request(makeApp()).post('/api/v2/media/sign').set('Authorization', 'Bearer good-token').send({ contentType, size: 10 });
      expect(res.status).toBe(400);
    }
  });

  it('201 returns a short-lived R2 presigned PUT bound to Content-Type', async () => {
    const res = await request(makeApp()).post('/api/v2/media/sign').set('Authorization', 'Bearer good-token').send({ contentType: 'image/webp', size: 2048 });
    expect(res.status).toBe(201);
    expect(res.body.provider).toBe('r2');
    expect(res.body.expiresIn).toBeLessThanOrEqual(300);
    const url = new URL(res.body.uploadUrl);
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toContain('content-type');
    expect(res.body.publicUrl).toMatch(/^https:\/\/media\.example\.com\/posts\/user-1\/.+\.webp$/);
    // the secret must never be echoed to the client
    expect(JSON.stringify(res.body)).not.toContain('test-secret');
  });

  it('Cloudinary signer returns signed params without leaking the API secret', async () => {
    const res = await request(makeApp(createCloudinarySigner(env)))
      .post('/api/v2/media/sign')
      .set('Authorization', 'Bearer good-token')
      .send({ contentType: 'image/jpeg', size: 2048 });
    expect(res.status).toBe(201);
    expect(res.body.fields.signature).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(res.body)).not.toContain('cloud-secret');
  });
});

describe('POST /api/v2/media/avatar (multer memory + magic bytes)', () => {
  it('accepts a real PNG', async () => {
    const res = await request(makeApp()).post('/api/v2/media/avatar').set('Authorization', 'Bearer good-token').attach('avatar', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
  });

  it('rejects an executable renamed to .png', async () => {
    const res = await request(makeApp()).post('/api/v2/media/avatar').set('Authorization', 'Bearer good-token').attach('avatar', EXE, { filename: 'evil.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
  });

  it('rejects files over 5MB', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await request(makeApp()).post('/api/v2/media/avatar').set('Authorization', 'Bearer good-token').attach('avatar', big, { filename: 'big.png', contentType: 'image/png' });
    expect([400, 413]).toContain(res.status);
  });
});

describe('POST /api/v2/posts validation', () => {
  it('401 without token', async () => {
    expect((await request(makeApp()).post('/api/v2/posts').send({ caption: 'x' })).status).toBe(401);
  });
  it('400 for empty caption (validated before touching MongoDB)', async () => {
    const res = await request(makeApp()).post('/api/v2/posts').set('Authorization', 'Bearer good-token').send({ caption: '   ' });
    expect(res.status).toBe(400);
  });
  it('400 for non-https mediaUrl', async () => {
    const res = await request(makeApp()).post('/api/v2/posts').set('Authorization', 'Bearer good-token').send({ caption: 'ok', mediaUrl: 'http://evil.test/x.png' });
    expect(res.status).toBe(400);
  });
  it('400 for mediaUrl outside the media CDN', async () => {
    const res = await request(makeApp()).post('/api/v2/posts').set('Authorization', 'Bearer good-token').send({ caption: 'ok', mediaUrl: 'https://evil.test/x.png' });
    expect(res.status).toBe(400);
  });
});

describe('sniffImageMime', () => {
  it('detects jpeg/png/webp and rejects others', () => {
    expect(sniffImageMime(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageMime(PNG)).toBe('image/png');
    expect(sniffImageMime(Buffer.from('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp');
    expect(sniffImageMime(EXE)).toBeNull();
  });
});
