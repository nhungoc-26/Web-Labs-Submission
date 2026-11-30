import { createApp } from './app.js';
import { connectDB, disconnectDB } from './db.js';

const PORT = Number(process.env.PORT) || 4000;

async function main() {
  await connectDB(process.env.MONGODB_URI);

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`🚀 Reels API: http://localhost:${PORT}`);
  });

  // Tắt êm: đóng HTTP server rồi đóng kết nối DB
  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down…`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('❌ Không khởi động được server:', err);
  process.exit(1);
});
