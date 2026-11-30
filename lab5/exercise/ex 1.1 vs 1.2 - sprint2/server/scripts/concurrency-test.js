// ============================================================
// Kiểm chứng $inc chống race condition.
// Bắn N request PATCH /endorse ĐỒNG THỜI -> số tăng phải đúng bằng N.
// Yêu cầu: server đang chạy (npm run dev) và đã seed.
// Chạy: npm run test:concurrency
// ============================================================
const BASE = `http://localhost:${process.env.PORT || 4000}`;
const N = Number(process.argv[2]) || 200;

const list = await fetch(`${BASE}/api/v2/reels`).then((r) => r.json());
if (!list.length) {
  console.error('Chưa có reel nào. Chạy "npm run seed" trước.');
  process.exit(1);
}

const target = list[0];
const before = target.endorsements;

const results = await Promise.all(
  Array.from({ length: N }, () =>
    fetch(`${BASE}/api/v2/reels/${target._id}/endorse`, { method: 'PATCH' })
  )
);
const failed = results.filter((r) => !r.ok).length;

const after = (await fetch(`${BASE}/api/v2/reels/${target._id}`).then((r) => r.json())).endorsements;

console.log(`Reel:    ${target._id}`);
console.log(`Trước:   ${before}`);
console.log(`Gửi:     ${N} request đồng thời (${failed} lỗi)`);
console.log(`Sau:     ${after}`);
console.log(after - before === N - failed ? '✅ PASS – không mất lượt nào' : '❌ FAIL – có race condition');
