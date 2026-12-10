# Homework 1 · #JusticeForHimassTanVuu Telemetry Reels Platform

60fps Handcam POV Archive · Frame Recoil Telemetry HUD · Idempotent Atomic `$inc` Petition.

```
hw1/
├── server/   Express 5 · Mongoose 8 (Reel, AppealSignature) · PATCH /api/v2/reels/:id/endorse
├── client/   React 19 · Vite · 100dvh scroll-snap reels · CSS @keyframes HUD
└── scripts/make-clips.sh   tạo clip demo 60fps (ffmpeg)
```

## Chạy local
```bash
cd server && cp .env.example .env && npm install
npm run seed      # 6 clip demo (Himass/TanVuu × PNC 2025 / Asia Stars 2026 · Day 1)
npm run dev       # :4000
cd ../client && npm install && npm run dev   # :5173 (proxy /api → :4000)
```

## Kiểm thử
`cd server && npm test` → 4 unit test (offline): lần đầu 200, lặp lại 409 không cộng đôi, **10 request đồng thời cùng voter chỉ tính 1**, voter khác nhau cộng đủ, 400/404. Integration test (supertest + MongoDB thật, burst 20 request) tự chạy khi `mongodb-memory-server` tải được mongod.

## Code contract (đối chiếu Part 2, Slide 30)

| Yêu cầu | Hiện thực |
|---------|-----------|
| Vertical reels feed 100dvh scroll-snap | `client/src/styles.css` `.feed` (`height:100dvh; scroll-snap-type:y mandatory`), `.reel` (`scroll-snap-align:start; scroll-snap-stop:always`) |
| IntersectionObserver 60fps playback + guarded `video.play().catch()` | `client/src/components/ReelCard.jsx` — play khi ≥60% hiển thị, pause khi rời/ẩn tab; `.catch()` → nút "Phát clip". Đo fps thật bằng `requestVideoFrameCallback` (hiển thị ở HUD: *playback 60 fps*) |
| Pure CSS @keyframes marquee + HUD (fps, verticalRecoilDeg, syncOffsetMs) | `TelemetryHUD.jsx` + `@keyframes marquee` (tắt khi `prefers-reduced-motion`) |
| Zero-effect derived filtering + AbortController | `App.jsx`: danh sách & số đếm tính bằng `useMemo` trong render, **không** `useEffect` đồng bộ state; `useReels.js` / `CasePanel.jsx`: fetch hủy bằng `AbortController` |
| Semantic WCAG 2.2 AA (`<button>`, `aria-pressed`, stable `_id` keys) | Toggle lọc & nút ký là `<button aria-pressed>`; `key={reel._id}`; skip link, `aria-live` thông báo, focus-visible, target ≥44px, `<dialog>` hồ sơ |
| Mongoose 8 AppealSignature, unique `{reelId, voterHash}` | `server/src/models/AppealSignature.js` (`voterHash` = sha256(salt:voterId), không lưu id thô) |
| Idempotent PATCH, atomic `$inc`, 409 on E11000 | `server/src/services/endorse.js`: insert chữ ký → E11000 ⇒ **409** (kèm số hiện tại) → `findByIdAndUpdate({$inc})` → bù trừ nếu reel biến mất |
| Grounded esports case data (23/09/2026) | `server/src/data/caseData.js` + `GET /api/v2/case`: timeline có nguồn từng mốc, ghi chú chỗ các báo mâu thuẫn |

## Lưu ý trung thực dữ liệu
- Timeline lấy từ báo chí (Tuổi Trẻ News 24/09/2026, Ace Esports Insiders, Tiền Phong 06/10/2026). Lý do KRAFTON công bố là **stream sniping / dùng thông tin bên ngoài**.
- Clip trong `client/public/clips` là **video tổng hợp 60fps** (`scripts/make-clips.sh`), telemetry là **số liệu demo** (`synthetic: true`), giao diện đều gắn nhãn. Thay bằng footage thật bạn có quyền sử dụng bằng cách sửa `videoUrl` trong `server/src/data/reelFixtures.js`.

## API
| Method | Path | Ghi chú |
|--------|------|---------|
| GET | `/api/v2/reels?player=&stage=` | header `X-Voter-Id` (tùy chọn) → trả `endorsedByMe` |
| GET | `/api/v2/reels/:id` | kèm `telemetry.samples` |
| PATCH | `/api/v2/reels/:id/endorse` | header `X-Voter-Id` bắt buộc · 200 / **409** / 400 / 404 |
| GET | `/api/v2/case` | hồ sơ vụ việc + nguồn |
