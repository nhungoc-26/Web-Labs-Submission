import mongoose from 'mongoose';
import { createApp } from './app.js';
import { createPusher } from './realtime/pusher.js';
import { startRoomChangeStreams } from './realtime/changeStreams.js';
import { Message } from './models/Message.js';

const PORT = Number(process.env.PORT) || 4000;
const REALTIME_MODE = process.env.REALTIME_MODE === 'direct' ? 'direct' : 'changestream';

for (const key of ['MONGODB_URI', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY']) {
  if (!process.env[key]) {
    console.error(`Missing env ${key} — copy .env.example to .env`);
    process.exit(1);
  }
}

await mongoose.connect(process.env.MONGODB_URI);
await Message.syncIndexes();

const pusher = createPusher();
const stopStreams = REALTIME_MODE === 'changestream' ? startRoomChangeStreams({ Message, pusher }) : async () => {};

const server = createApp({ pusher, realtimeMode: REALTIME_MODE }).listen(PORT, () =>
  console.log(`HW3 API on :${PORT} (realtime: ${REALTIME_MODE})`)
);

const shutdown = async () => {
  server.close();
  await stopStreams();
  await mongoose.disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
