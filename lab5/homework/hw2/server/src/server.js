import mongoose from 'mongoose';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 4000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is not set. Copy .env.example to .env');
  process.exit(1);
}

await mongoose.connect(MONGODB_URI);
// Build the unique {reelId, voterHash} index before accepting writes.
await mongoose.connection.syncIndexes();

const server = createApp().listen(PORT, () => console.log(`API on http://localhost:${PORT}`));

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  });
}
