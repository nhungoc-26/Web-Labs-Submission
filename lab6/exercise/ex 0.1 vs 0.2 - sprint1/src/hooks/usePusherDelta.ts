import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import Pusher from 'pusher-js';
import { env } from '../lib/env';
import { PostSchema } from '../lib/schemas';
import type { Post, PostDelta } from '../types';
import { mergePostDelta } from './mergePostDelta';

export type PusherStatus = 'disabled' | 'connecting' | 'connected' | 'unavailable';

interface Options {
  channel?: string;
  onStatus?: (status: PusherStatus) => void;
}

/**
 * Sprint 1 – usePusherDelta: subscribes once, prepends newly created posts, de-duplicates by
 * `_id`, and tears everything down on unmount (Exercise 0.2 – clean resource teardown).
 */
export function usePusherDelta(setPosts: Dispatch<SetStateAction<Post[]>>, { channel = 'feed', onStatus }: Options = {}) {
  // Keep the latest callback without re-subscribing when the parent re-renders.
  const statusRef = useRef(onStatus);
  useEffect(() => {
    statusRef.current = onStatus;
  }, [onStatus]);

  useEffect(() => {
    if (!env.VITE_PUSHER_KEY) {
      statusRef.current?.('disabled');
      return;
    }

    const pusher = new Pusher(env.VITE_PUSHER_KEY, { cluster: env.VITE_PUSHER_CLUSTER });
    const ch = pusher.subscribe(channel);

    pusher.connection.bind('state_change', ({ current }: { current: string }) => {
      statusRef.current?.(current === 'connected' ? 'connected' : current === 'connecting' ? 'connecting' : 'unavailable');
    });

    const apply = (delta: PostDelta) => setPosts((prev) => mergePostDelta(prev, delta));

    ch.bind('post.created', (raw: unknown) => {
      const parsed = PostSchema.safeParse(raw);
      if (parsed.success) apply({ type: 'post.created', post: parsed.data });
    });
    ch.bind('post.updated', (raw: unknown) => {
      const parsed = PostSchema.safeParse(raw);
      if (parsed.success) apply({ type: 'post.updated', post: parsed.data });
    });
    ch.bind('post.deleted', (raw: unknown) => {
      if (raw && typeof raw === 'object' && 'postId' in raw && typeof raw.postId === 'string') {
        apply({ type: 'post.deleted', postId: raw.postId });
      }
    });

    return () => {
      ch.unbind_all();
      pusher.unsubscribe(channel);
      pusher.disconnect();
    };
  }, [channel, setPosts]);
}
