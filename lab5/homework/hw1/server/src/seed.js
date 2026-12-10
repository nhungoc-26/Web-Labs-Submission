import mongoose from 'mongoose';
import { Reel } from './models/Reel.js';
import { AppealSignature } from './models/AppealSignature.js';
import { REEL_FIXTURES } from './data/reelFixtures.js';

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is not set');
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URI);
await mongoose.connection.syncIndexes();
await AppealSignature.deleteMany({});
await Reel.deleteMany({});
const docs = await Reel.insertMany(REEL_FIXTURES);
console.log(`Seeded ${docs.length} reels`);
await mongoose.disconnect();
