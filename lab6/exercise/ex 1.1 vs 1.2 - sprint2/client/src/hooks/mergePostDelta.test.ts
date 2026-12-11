import { describe, expect, it } from 'vitest';
import type { Post } from '../types';
import { dedupeById, mergePostDelta } from './mergePostDelta';

const post = (id: string, caption = id): Post => ({
  _id: id,
  authorUid: 'u1',
  authorName: 'tester',
  caption,
  mediaUrl: null,
  likes: [],
  verifiedBy: [],
  createdAt: '2026-12-11T00:00:00.000Z',
});

describe('mergePostDelta', () => {
  it('prepends a newly created post', () => {
    const next = mergePostDelta([post('a')], { type: 'post.created', post: post('b') });
    expect(next.map((p) => p._id)).toEqual(['b', 'a']);
  });

  it('de-duplicates a created post that is already in the feed (own optimistic insert + Pusher echo)', () => {
    const next = mergePostDelta([post('b'), post('a')], { type: 'post.created', post: post('b', 'edited') });
    expect(next).toHaveLength(2);
    expect(next[0]?.caption).toBe('edited');
  });

  it('replaces an updated post in place without reordering', () => {
    const next = mergePostDelta([post('a'), post('b'), post('c')], { type: 'post.updated', post: post('b', 'x') });
    expect(next.map((p) => p.caption)).toEqual(['a', 'x', 'c']);
  });

  it('removes a deleted post', () => {
    expect(mergePostDelta([post('a'), post('b')], { type: 'post.deleted', postId: 'a' }).map((p) => p._id)).toEqual(['b']);
  });

  it('never mutates the previous state array', () => {
    const prev = Object.freeze([post('a')]);
    expect(() => mergePostDelta(prev, { type: 'post.created', post: post('b') })).not.toThrow();
  });
});

describe('dedupeById', () => {
  it('keeps the first occurrence', () => {
    expect(dedupeById([post('a', '1'), post('a', '2'), post('b')]).map((p) => p.caption)).toEqual(['1', 'b']);
  });
});
