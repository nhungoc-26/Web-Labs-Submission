// ============================================================
// MIGRATION: likes (String) -> endorsements (Number, >= 0)
// Chạy: npm run migrate:likes
// - Dùng update với aggregation pipeline: chuyển kiểu NGAY TRÊN SERVER,
//   1 lệnh cho toàn bộ collection, không tải document về Node.
// - Giá trị rác ("abc", null, "-5") -> 0.
// - Nếu document đã có endorsements thì cộng dồn.
// - Xoá field likes cũ.
// ============================================================
import { connectDB, disconnectDB } from '../src/db.js';
import { Reel } from '../src/models/Reel.js';

await connectDB(process.env.MONGODB_URI);

const result = await Reel.collection.updateMany(
  { likes: { $exists: true } },
  [
    {
      $set: {
        endorsements: {
          $add: [
            { $ifNull: ['$endorsements', 0] },
            {
              $max: [
                0,
                {
                  $convert: {
                    input: { $trim: { input: { $toString: '$likes' } } },
                    to: 'int',
                    onError: 0,
                    onNull: 0,
                  },
                },
              ],
            },
          ],
        },
      },
    },
    { $unset: 'likes' },
  ]
);

console.log(`🔁 Đã migrate ${result.modifiedCount}/${result.matchedCount} document.`);
await disconnectDB();
