import Pusher from 'pusher';
import type { Env } from '../env.js';
import type { PostDTO } from '../models/Post.js';

export interface Realtime {
  postCreated(post: PostDTO): Promise<void>;
  postUpdated(post: PostDTO): Promise<void>;
}

const noop: Realtime = { postCreated: async () => {}, postUpdated: async () => {} };

/** Pushes single-post deltas (never "refetch everything") on the `feed` channel. */
export function createRealtime(env: Env): Realtime {
  if (!env.PUSHER_APP_ID || !env.PUSHER_SECRET) return noop;
  const pusher = new Pusher({ appId: env.PUSHER_APP_ID, key: env.PUSHER_KEY, secret: env.PUSHER_SECRET, cluster: env.PUSHER_CLUSTER, useTLS: true });
  const send = async (event: string, data: unknown) => {
    try {
      await pusher.trigger('feed', event, data);
    } catch (err) {
      console.error('[realtime] trigger failed', err); // non-fatal: the REST write already succeeded
    }
  };
  return {
    postCreated: (post) => send('post.created', post),
    postUpdated: (post) => send('post.updated', post),
  };
}
