// Tạo dữ liệu mẫu: npm run seed
// Video là clip mẫu công khai, dùng thay cho handcam thật trong bài lab.
import { connectDB, disconnectDB } from '../src/db.js';
import { Reel } from '../src/models/Reel.js';

const SEED = [
  { player: 'Himass', handle: '@himass', map: 'Erangel', caption: 'Handcam POV – spray control round 12', song: 'PGS Theme – Lo-fi', videoUrl: 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/360/Jellyfish_360_10s_1MB.mp4' },
  { player: 'TanVuu', handle: '@tanvuu', map: 'Miramar', caption: 'Handcam POV – flick + recoil, không macro', song: 'Desert Wind – Synthwave', videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4' },
  { player: 'Himass', handle: '@himass', map: 'Taego', caption: 'Mouse cam + telemetry overlay', song: 'Night Drop – Ambient', videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4' },
  { player: 'TanVuu', handle: '@tanvuu', map: 'Rondo', caption: 'Handcam POV – 1v3 clutch zone cuối', song: 'Final Circle – Orchestral', videoUrl: 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4' },
  { player: 'Himass', handle: '@himass', map: 'Sanhok', caption: 'Setup bàn phím + chuột, không phần mềm lạ', song: 'Jungle Run – Lo-fi', videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4' },
  { player: 'TanVuu', handle: '@tanvuu', map: 'Vikendi', caption: 'Handcam POV – sniper quickscope', song: 'Snowfall – Piano', videoUrl: 'https://test-videos.co.uk/vids/sintel/mp4/h264/360/Sintel_360_10s_1MB.mp4' },
];

await connectDB(process.env.MONGODB_URI);
await Reel.deleteMany({});
const docs = await Reel.insertMany(SEED);
console.log(`🌱 Đã tạo ${docs.length} reel:`);
docs.forEach((d) => console.log(`   ${d._id}  ${d.player.padEnd(7)} ${d.map}`));
await disconnectDB();
