import type { Post, PostDelta } from '../types';

/**
 * Exercise 0.2 – delta-state sync. Instead of refetching the whole /posts collection on every
 * Pusher event, merge the single changed post into state, de-duplicated by `_id`.
 * Pure function → trivially unit-testable.
 */
export function mergePostDelta(posts: readonly Post[], delta: PostDelta): Post[] {
  switch (delta.type) {
    case 'post.created': {
      if (posts.some((p) => p._id === delta.post._id)) {
        return posts.map((p) => (p._id === delta.post._id ? delta.post : p));
      }
      return [delta.post, ...posts];
    }
    case 'post.updated':
      return posts.map((p) => (p._id === delta.post._id ? delta.post : p));
    case 'post.deleted':
      return posts.filter((p) => p._id !== delta.postId);
  }
}

/** De-duplicate an arbitrary list by `_id`, keeping the first occurrence (newest-first lists). */
export function dedupeById(posts: readonly Post[]): Post[] {
  const seen = new Set<string>();
  return posts.filter((p) => (seen.has(p._id) ? false : (seen.add(p._id), true)));
}
