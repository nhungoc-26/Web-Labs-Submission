import Pusher from 'pusher';

/** Server-side Pusher client from env, or a logging no-op when not configured (local dev). */
export function createPusher(env = process.env) {
  const { PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER } = env;
  if (PUSHER_APP_ID && PUSHER_KEY && PUSHER_SECRET && PUSHER_CLUSTER) {
    return new Pusher({
      appId: PUSHER_APP_ID,
      key: PUSHER_KEY,
      secret: PUSHER_SECRET,
      cluster: PUSHER_CLUSTER,
      useTLS: true
    });
  }
  console.warn('[pusher] not configured — realtime events will only be logged');
  return {
    trigger: async (channel, event) => console.log(`[pusher:noop] ${channel} ${event}`),
    authorizeChannel: () => {
      throw new Error('Pusher not configured');
    }
  };
}
