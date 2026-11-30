# Sprint 2 – Handcam POV 60fps Reels & Atomic Petition Counter

Gộp **Exercise 1.1** (Reels frontend), **Exercise 1.2** (Express 5 + Mongoose 8 API) và **Sprint 2**. Mỗi reel là một clip handcam POV của Himass hoặc TanVuu. Nút 📋 là bộ đếm chữ ký kiến nghị, gọi `PATCH /api/v2/reels/:id/endorse` và server tăng số đếm nguyên tử bằng `$inc`.

> Video là clip mẫu công khai, dùng thay cho handcam thật trong bài lab.

```
├── client/   # Ex 1.1 – React + Vite: 100dvh scroll-snap, IntersectionObserver 0.75
└── server/   # Ex 1.2 – Express 5 + Mongoose 8: endorsements Number, $inc nguyên tử
```

## Chạy

Cần **Node ≥ 20.6** và **MongoDB** (cài local hoặc dùng MongoDB Atlas miễn phí).

**Terminal 1 – server**
```bash
cd server
cp .env.example .env        # sửa MONGODB_URI nếu dùng Atlas
npm install
npm run seed                # tạo 6 reel handcam POV
npm run dev                 # http://localhost:4000
```

**Terminal 2 – client**
```bash
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:4000
npm install
npm run dev                 # http://localhost:5173
```

> Trên Windows PowerShell, dùng `copy .env.example .env` thay cho `cp`.
>
> Client vẫn chạy được khi không có server: bỏ trống `VITE_API_URL`, app sẽ dùng dữ liệu mẫu và đếm cục bộ. Khi đó nút Stress test sẽ bị ẩn.

---

## Exercise 1.1 – Reels frontend

| Yêu cầu | Ở đâu |
|---|---|
| Container `100dvh` + `scroll-snap-type: y mandatory` | `client/src/index.css` → `.reel-feed`, `.reel-card` (có thêm `scroll-snap-stop: always`) |
| `object-fit: cover` | `.reel-card__video` |
| `IntersectionObserver({ threshold: 0.75 })` + `video.play().catch()` | `client/src/components/ReelCard.jsx` |
| Dừng video khi ra khỏi màn hình + `disconnect()` khi unmount | `ReelCard.jsx` |
| Bỏ `react-ticker` → marquee CSS `@keyframes` | `components/Marquee.jsx` + `@keyframes marquee` |
| Bỏ MUI v4 → `<button>` semantic có a11y | `components/ActionBar.jsx`, SVG inline trong `icons.jsx` |
| 60fps | Chỉ animate `transform`, có `will-change`, `contain: layout paint`, `preload="metadata"`, tôn trọng `prefers-reduced-motion` |

`client/package.json` chỉ có `react` và `react-dom`, không phụ thuộc thư viện UI nào.

## Exercise 1.2 – Reels backend

| Yêu cầu | Ở đâu |
|---|---|
| Bỏ callback Mongoose cũ | `server/src/db.js` dùng `await mongoose.connect(uri)` |
| Bỏ cờ kết nối lỗi thời (`useNewUrlParser`, `useUnifiedTopology`…) | `server/src/db.js` |
| Express 5, không crash vì lỗi async | Error handler tập trung trong `server/src/app.js` |
| `likes: String` → `endorsements: { type: Number, default: 0, min: 0 }` | `server/src/models/Reel.js` (có kiểm tra thêm số nguyên) |
| Migrate dữ liệu `likes` cũ | `npm run migrate:likes` |
| `findByIdAndUpdate` + `{ $inc: { endorsements: 1 } }` | `server/src/routes/reels.js` |

## Sprint 2 – đối chiếu yêu cầu

| Yêu cầu | Cách làm |
|---|---|
| **Nối ReelCard.jsx với `PATCH /api/v2/reels/:id/endorse`** | `ReelCard.jsx` dùng hook `useEndorse` (`hooks/useEndorse.js`), hook gọi `endorseReel()` trong `lib/api.js`. Không chặn click liên tiếp. Số hiển thị = số server đã xác nhận (lấy `Math.max` để response về trễ không làm số bị lùi) + số request đang gửi. |
| **Auto-pause chặn media nền khi cuộn nhanh** | Observer pause video ngay khi ra khỏi vùng 75%. Thêm pause khi chuyển tab (`visibilitychange`). HUD `PlaybackMonitor` ở cuối màn hình đếm số video đang phát và mức **đỉnh**. |
| **Stress test click đồng thời** | Nút **🧪 Stress test** (`StressTestPanel.jsx`) bắn N PATCH cùng lúc rồi so sánh trước/sau. Server có thêm script `npm run test:concurrency`. |

### Cách kiểm chứng (chụp màn hình để nộp)

**1. Auto-pause khi cuộn nhanh**
1. Mở app, bấm **Reset** trên HUD ở cuối màn hình.
2. Cuộn thật nhanh lên xuống qua cả 6 reel, khoảng 10 giây.
3. HUD phải hiện **Đỉnh: 1** và **✅ Không có media nền**.
4. Có thể kiểm tra thêm: DevTools → **More tools → Media**. Chỉ player của reel đang xem ở trạng thái *playing*.

**2. Stress test nguyên tử**
- **Trên giao diện:** bấm **🧪 Stress test**, chọn reel, nhập 100 rồi bấm **Bắn 100 PATCH cùng lúc**. Kết quả phải là `Sau = Trước + 100` và **✅ PASS**.
- **Click tay:** bấm nút 📋 liên tục thật nhanh. Pill "+N đang gửi" sẽ hiện rồi tự về 0, số cuối cùng khớp với số lần bấm.
- **Bằng script** (khi server đang chạy, mở terminal thứ 3):
  ```bash
  cd server
  npm run test:concurrency        # mặc định 200 request
  ```
  Kết quả phải ra `✅ PASS – không mất lượt nào`.

## API

| Method | Path | Mô tả |
|---|---|---|
| GET | `/api/v2/reels?player=Himass` | Danh sách reel (lọc theo người chơi nếu có) |
| GET | `/api/v2/reels/:id` | Chi tiết một reel |
| POST | `/api/v2/reels` | Tạo reel (`player`, `handle`, `map`, `caption`, `song`, `videoUrl`) |
| PATCH | `/api/v2/reels/:id/endorse` | +1 chữ ký (nguyên tử) |
| GET | `/health` | Trạng thái server và DB |
