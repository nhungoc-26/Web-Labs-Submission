import { ROOM_SLUGS, channelFor, NEW_MESSAGE_EVENT } from '../lib/rooms.js';
import { toPublicMessage } from '../models/Message.js';

/** Forward one change-stream insert event to the room's private Pusher channel. */
export async function publishChange(pusher, change) {
  const doc = change?.fullDocument;
  if (change?.operationType !== 'insert' || !doc || !ROOM_SLUGS.includes(doc.room)) return false;
  await pusher.trigger(channelFor(doc.room), NEW_MESSAGE_EVENT, toPublicMessage(doc));
  return true;
}

/** Pipeline scoped to inserts of ONE room — the DB filters, not Node. */
export const roomPipeline = slug => [
  { $match: { operationType: 'insert', 'fullDocument.room': slug } },
  { $project: { operationType: 1, fullDocument: 1, ns: 1 } }
];

/**
 * Opens one scoped Change Stream per room. Each stream remembers its resume
 * token and reopens with exponential backoff after errors (e.g. Atlas
 * failover), so no inserts are missed or duplicated.
 * Requires a replica set (MongoDB Atlas qualifies).
 *
 * @returns {() => Promise<void>} stop function
 */
export function startRoomChangeStreams({ Message, pusher, rooms = ROOM_SLUGS, logger = console }) {
  const state = new Map(); // slug → { stream, resumeToken, attempts, timer }
  let stopped = false;

  const open = slug => {
    const s = state.get(slug) ?? { resumeToken: undefined, attempts: 0 };
    state.set(slug, s);
    const options = s.resumeToken ? { resumeAfter: s.resumeToken } : {};
    const stream = Message.watch(roomPipeline(slug), options);
    s.stream = stream;

    stream.on('change', async change => {
      s.resumeToken = change._id;
      s.attempts = 0;
      try {
        await publishChange(pusher, change);
      } catch (err) {
        logger.error(`[changestream:${slug}] pusher trigger failed`, err.message);
      }
    });
    stream.on('error', err => {
      logger.error(`[changestream:${slug}] error`, err.message);
      stream.close().catch(() => {});
      if (stopped) return;
      const delay = Math.min(30_000, 500 * 2 ** s.attempts++);
      s.timer = setTimeout(() => open(slug), delay);
    });
    logger.info?.(`[changestream:${slug}] watching`);
  };

  rooms.forEach(open);

  return async () => {
    stopped = true;
    for (const s of state.values()) {
      clearTimeout(s.timer);
      await s.stream?.close().catch(() => {});
    }
  };
}
