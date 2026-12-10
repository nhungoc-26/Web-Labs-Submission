# Deploy checklist (HW3)

Stack đề xuất (đều có free tier): **MongoDB Atlas** (replica set → Change Streams) · **Render** (API) · **Vercel** (client) · **Firebase Auth** · **Pusher Channels**.

## 1. Dịch vụ bên ngoài
1. **MongoDB Atlas** → tạo cluster M0 → Database Access (user/password) → Network Access thêm `0.0.0.0/0` (hoặc IP của Render) → copy connection string.
2. **Firebase** → tạo project → Authentication → Sign-in method → bật **Google**.
   - Project settings → General → *Add web app* → lấy `apiKey`, `authDomain`, `projectId`, `appId` (cho client).
   - Project settings → Service accounts → *Generate new private key* → lấy `project_id`, `client_email`, `private_key` (cho server). **Không commit file JSON này.**
   - Authentication → Settings → **Authorized domains**: thêm domain Vercel của bạn.
3. **Pusher** → Channels → tạo app (cluster `ap1` – Singapore) → App Keys. Bật *Client events*: **không cần**.

## 2. API lên Render
- New → **Blueprint** → chọn repo (dùng `render.yaml` ở thư mục này) hoặc Web Service với Root Directory `lab5/homework/hw3/server`, Build `npm ci`, Start `npm start`, Health check `/healthz`.
- Environment: điền đủ biến trong `server/.env.example`. `FIREBASE_PRIVATE_KEY` dán nguyên chuỗi có `\n`. `CORS_ORIGIN` = URL Vercel (vd. `https://s3t-chat.vercel.app`).
- Kiểm tra: `curl https://<api>.onrender.com/healthz` → `{"ok":true,"db":"up","realtimeMode":"changestream"}`; `curl https://<api>/api/v3/rooms` → **401**.

## 3. Client lên Vercel
- Import repo → Root Directory `lab5/homework/hw3/client` → Framework Vite.
- Env: `VITE_API_BASE=https://<api>.onrender.com`, các `VITE_FIREBASE_*`, `VITE_PUSHER_KEY`, `VITE_PUSHER_CLUSTER`.
- `vercel.json` đã có rewrite SPA.

## 4. Nghiệm thu sau deploy
- [ ] Đăng nhập Google OK, đăng xuất đóng socket.
- [ ] Mở 2 trình duyệt, chat cả 2 phòng: tin đến realtime, đúng phòng.
- [ ] DevTools → Network → WS: **đúng 1** kết nối `ws-ap1.pusher.com` sau 20+ tin nhắn và khi đổi phòng.
- [ ] Gọi API không token → 401.
- [ ] Thu hẹp cửa sổ < 600px: nút ☰ xuất hiện, `aria-expanded` đổi true/false.
- [ ] Lighthouse (Chrome DevTools) Accessibility ≥ 95 (bản local đạt 100).
- [ ] `git ls-files | grep -E '(^|/)\.env$'` không ra gì.
- [ ] Điền link vào README và bổ sung mục mới vào `AI_FAILURE_AUDIT.md` nếu gặp lỗi khi deploy.
