import Pusher from 'pusher';
import { loadConfig } from './config.js';
import { connectDB, disconnectDB } from './db.js';
import { createApp } from './app.js';
import { initFirebaseAdmin } from './lib/firebaseAdmin.js';
import { verifyFirebaseToken } from './middleware/verifyFirebaseToken.js';
import { Message } from './models/Message.js';
import { startMessageStream } from './changeStream.js';

async function main() {
  const config = loadConfig(); // throw nếu thiếu biến môi trường

  await connectDB(config.mongoUri);

  const adminAuth = initFirebaseAdmin(config.firebase);
  const pusher = new Pusher({ ...config.pusher, useTLS: true });
  const stopStream = startMessageStream({ Message, pusher });

  const app = createApp({
    requireAuth: verifyFirebaseToken(adminAuth),
    corsOrigin: config.corsOrigin,
  });

  const server = app.listen(config.port, () => {
    console.log(`🚀 Realtime API: http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down…`);
    server.close(async () => {
      await stopStream();
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('❌ Không khởi động được server:', err.message);
  process.exit(1);
});
