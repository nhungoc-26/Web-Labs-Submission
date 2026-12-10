import Pusher from 'pusher-js';
import { authFetch } from '../lib/api.js';

/**
 * Module-level singleton → exactly ONE Pusher connection (one WebSocket) for
 * the whole app, no matter how many rooms, components, re-renders or messages.
 * Channel subscriptions are reference-counted so StrictMode double-mounts and
 * multiple consumers never leak or double-subscribe.
 */
let instance = null;
let instancesCreated = 0;
const channelRefs = new Map();

export function getPusher() {
  if (!instance) {
    instance = new Pusher(import.meta.env.VITE_PUSHER_KEY, {
      cluster: import.meta.env.VITE_PUSHER_CLUSTER,
      forceTLS: true,
      // Private channels are authorised by our API using the Firebase Bearer token.
      channelAuthorization: {
        customHandler: ({ socketId, channelName }, callback) => {
          authFetch('/api/v3/pusher/auth', {
            method: 'POST',
            body: { socket_id: socketId, channel_name: channelName }
          })
            .then(data => callback(null, data))
            .catch(err => callback(err, null));
        }
      }
    });
    instancesCreated += 1;
  }
  return instance;
}

export function acquireChannel(name) {
  const pusher = getPusher();
  const count = channelRefs.get(name) ?? 0;
  channelRefs.set(name, count + 1);
  return count === 0 ? pusher.subscribe(name) : pusher.channel(name) ?? pusher.subscribe(name);
}

export function releaseChannel(name) {
  const count = (channelRefs.get(name) ?? 1) - 1;
  if (count <= 0) {
    channelRefs.delete(name);
    instance?.unsubscribe(name);
  } else {
    channelRefs.set(name, count);
  }
}

/** Called on sign-out: closes the socket so a signed-out tab holds no connection. */
export function disconnectPusher() {
  instance?.disconnect();
  instance = null;
  channelRefs.clear();
}

export function pusherStats() {
  return {
    instancesCreated,
    activeSockets: instance ? 1 : 0,
    state: instance?.connection?.state ?? 'disconnected',
    subscriptions: Object.fromEntries(channelRefs)
  };
}

if (import.meta.env.DEV && typeof window !== 'undefined') window.__pusherStats = pusherStats;
