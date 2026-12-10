import mongoose from 'mongoose';
import { Message } from './models/Message.js';

await mongoose.connect(process.env.MONGODB_URI);
await Message.syncIndexes();
const bot = { uid: 'system', name: 'S3T Bot', photoURL: null };
await Message.insertMany([
  { room: 'community-appeal-hub', author: bot, text: 'Chào mừng tới Community Appeal Hub. Khi chia sẻ thông tin, vui lòng kèm nguồn (link báo chí, clip gốc).' },
  { room: 'community-appeal-hub', author: bot, text: 'Mốc chính thức: KRAFTON công bố án phạt ngày 23/09/2026 (Tuổi Trẻ News, 24/09/2026).' },
  { room: 'hen-ho-nhung-khong-yeu', author: bot, text: 'Phòng chiến thuật đã mở. Giữ trao đổi lịch sự nhé!' }
]);
console.log('Seeded welcome messages');
await mongoose.disconnect();
