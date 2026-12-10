# Homework 3 · Multi-Room Real-Time Chat & Production Deploy

Community Appeal Hub (`#JusticeForHimassTanVuu`) & phòng chiến thuật **'Hen Ho Nhung Khong Yeu'** (Khiem & Huong Giang).

```
hw3/
├── server/   Express 5 · Mongoose 8 · firebase-admin · Pusher · scoped Change Streams
├── client/   React 19 · Vite · Firebase v10+ modular Auth · pusher-js · @container drawer
├── AI_FAILURE_AUDIT.md
├── DEPLOY.md
└── render.yaml
```

## Chạy local

```bash
# 1) Server
cd server && cp .env.example .env     # điền MongoDB Atlas, Firebase Admin, Pusher
npm install && npm run seed && npm run dev      # http://localhost:4000/healthz

# 2) Client
cd ../client && cp .env.example .env  # điền VITE_FIREBASE_*, VITE_PUSHER_*
npm install && npm run dev                      # http://localhost:5173
```

> Mongo local không phải replica set? đặt `REALTIME_MODE=direct` (server publish sau insert). Atlas thì để `changestream`.

## Kiểm thử

| Lệnh | Kết quả |
|------|---------|
| `cd server && npm test` | Bearer guard (401 thiếu/sai token, 200 hợp lệ), Pusher auth chỉ cho kênh phòng hợp lệ, publish đúng kênh, change stream mở **1 stream/phòng** và reopen bằng resume token. Integration (MongoMemoryReplSet → change stream thật) tự chạy khi tải được mongod |
| `cd client && npm test` | **1 WebSocket** qua 25 tin nhắn + 2 consumer + StrictMode; 0 rebind khi re-render; bind = unbind sau unmount; đổi phòng không mở socket mới |
| `cd client && npm run contrast` | Tất cả cặp màu bubble/text ≥ 4.5:1 (thấp nhất 6.41:1) |
| Lighthouse 12 (đã chạy trên bản build) | Accessibility **100**, Best Practices **100** |

## Code contract (đối chiếu Part 2, Slide 32)

| Yêu cầu | Hiện thực |
|---------|-----------|
| Dual rooms | `server/src/lib/rooms.js` — `community-appeal-hub`, `hen-ho-nhung-khong-yeu`; kênh `private-room-<slug>` |
| Scoped MongoDB Change Streams | `server/src/realtime/changeStreams.js` — pipeline `$match {operationType:'insert','fullDocument.room':slug}` mỗi phòng, resume token, backoff |
| Leak-free Pusher hook, đúng 1 WebSocket | `client/src/realtime/pusherClient.js` (singleton + ref-count) · `usePusherChannel.js` (handler qua ref, cleanup unbind/unsubscribe) · test `usePusherChannel.test.jsx` |
| Firebase v10+ modular Google OAuth | `client/src/lib/firebase.js` (`signInWithPopup` → fallback `signInWithRedirect`) |
| Express 5 `verifyFirebaseToken` Bearer guard (401) | `server/src/middleware/verifyFirebaseToken.js` + `WWW-Authenticate`; client tự refresh token 1 lần khi 401 |
| Zero hardcoded secrets | `.env.example` ở server & client, `.env` trong `.gitignore`; Pusher secret + Firebase Admin key chỉ ở server |
| `@container` drawer 600px + `aria-expanded` | `client/src/styles.css` (`@container shell (min-width: 600px)`) · `ChatShell.jsx` (toggle `aria-expanded`/`aria-controls`, Esc đóng, trả focus) |
| ≥ 44×44px touch targets | `--tap: 44px` cho mọi button/textarea (đã quét tự động: 0 phần tử < 44px) |
| ≥ 4.5:1 bubble contrast | `scripts/check-contrast.mjs` |
| Lighthouse a11y ≥ 95 | 100 |
| AI_FAILURE_AUDIT.md | `./AI_FAILURE_AUDIT.md` (11 mục có bằng chứng) |
| Deployed URL + Repo | Làm theo `DEPLOY.md`, rồi điền link vào bảng dưới |

## Nộp bài

| Mục | Link |
|-----|------|
| Deployed URL (client) | _điền sau khi deploy_ |
| API URL | _điền sau khi deploy_ |
| Repo | _điền_ |
