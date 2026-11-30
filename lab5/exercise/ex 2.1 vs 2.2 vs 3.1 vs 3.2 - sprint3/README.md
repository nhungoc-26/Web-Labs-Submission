# Sprint 3 – Real-Time Agentic Web Chat Workspace

Gộp **Exercise 2.1** (realtime frontend), **2.2** (change streams + API xác minh token), **3.1** (WebMCP tool chỉ đọc), **3.2** (human-in-the-loop, `llms.txt`, Tailwind + lucide) và **Sprint 3**.

```
├── client/   # React + Vite + Tailwind v4 CSS Modules + lucide-react
│   ├── public/llms.txt                 # [3.2] mô tả API, rate limit, chính sách cho agent
│   └── src/
│       ├── hooks/useRealtimeRoom.js    # [2.1] 1 WebSocket / phòng, deps [roomId]
│       ├── lib/firebase.js             # [2.1] Firebase v10+ modular
│       ├── hooks/useEvidenceMcp.js     # [3.1] searchEvidenceClips (readOnlyHint)
│       ├── hooks/useSupportMcp.js      # [3.2] sendSupportMessage + xác nhận
│       ├── lib/webmcp.js, lib/consent.js, components/ConsentDialog.jsx
│       ├── dev/webmcpShim.js           # giả lập navigator.modelContext khi dev
│       └── components/                 # Workspace, ChatRoom, MessageList, Composer, AgentPanel
└── server/   # Express 5 + Mongoose 8 + Pusher + firebase-admin
    └── src/
        ├── models/Message.js           # [2.2] roomId, senderUid, senderName, role, timestamps
        ├── changeStream.js             # [2.2] watch insert -> pusher.trigger (+ resume token)
        ├── middleware/verifyFirebaseToken.js
        └── config.js                   # process.env, thiếu biến -> throw
```

## 1. Chuẩn bị (làm 1 lần)

| Dịch vụ | Việc cần làm | Lấy giá trị nào |
|---|---|---|
| **MongoDB Atlas** (free M0) | Tạo cluster, tạo user DB, Network Access cho IP của bạn | Connection string → `MONGODB_URI`. Atlas đã là replica set nên **Change Streams chạy được**. MongoDB cài local thì phải chạy dạng replica set. |
| **Pusher Channels** (free) | dashboard.pusher.com → Create app | `app_id`, `key`, `secret`, `cluster` |
| **Firebase** | Tạo project → Authentication → bật **Google** | Web app config → `VITE_FIREBASE_*`. Project settings → Service accounts → **Generate new private key** → `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` |

## 2. Chạy

**Terminal 1 – server**
```bash
cd server
copy .env.example .env      # macOS/Linux: cp
# điền MONGODB_URI, PUSHER_*, FIREBASE_*
npm install
npm run dev                 # http://localhost:5000
```
Khi chạy đúng, terminal sẽ in `✅ MongoDB connected`, `👂 Change stream…` và `🚀 Realtime API…`.

**Terminal 2 – client**
```bash
cd client
copy .env.example .env      # điền VITE_PUSHER_*, VITE_FIREBASE_*
npm install
npm run dev                 # http://localhost:5173
```

(Tuỳ chọn) Gán role cho tài khoản: `npm run set-role -- <uid> moderator` trong thư mục `server`, rồi đăng xuất và đăng nhập lại.

---

## Đối chiếu yêu cầu

### Exercise 2.1 – Real-time frontend
| Yêu cầu | Ở đâu |
|---|---|
| Bỏ leak WebSocket: deps chỉ `[roomId]`, cleanup có `disconnect()` | `hooks/useRealtimeRoom.js`: cleanup gồm `unbind_all` + `unsubscribe` + `disconnect`. `onMessage` giữ qua ref để không phải đưa vào deps |
| Bỏ key hard-code, đọc từ `import.meta.env.VITE_PUSHER_KEY` | `useRealtimeRoom.js`, `client/.env.example` |
| Firebase v8 → v10+ modular (`initializeApp`, `getAuth`, `signInWithPopup`) | `lib/firebase.js` |

### Exercise 2.2 – Real-time backend
| Yêu cầu | Ở đâu |
|---|---|
| Schema có cấu trúc: `roomId`, `senderUid`, `senderName`, `role`, `timestamps: true` | `models/Message.js` (thêm `origin: human/agent`, `strict: 'throw'`) |
| Change Stream cho sự kiện insert, phát `_id` đầy đủ để làm React key | `changeStream.js`. Lưu resume token, stream lỗi thì mở lại với `resumeAfter` (backoff tăng dần) |
| Key đọc từ `process.env` | `config.js` (thiếu biến thì throw ngay khi khởi động) |
| Middleware xác minh Firebase ID token | `middleware/verifyFirebaseToken.js`. Tên và role lấy từ token, không tin body |

### Exercise 3.1 – WebMCP
| Yêu cầu | Ở đâu |
|---|---|
| `navigator.modelContext.registerTool()` cho `searchEvidenceClips` | `hooks/useEvidenceMcp.js` |
| `readOnlyHint: true` | Đặt cả ở top-level (theo slide) và trong `annotations` (theo bản draft mới) |
| Gỡ bằng `unregisterTool()` khi unmount | Cleanup gọi `unregisterTool()` và `AbortController.abort()` |

### Exercise 3.2 – Agentic safety & polish
| Yêu cầu | Ở đâu |
|---|---|
| Tool thay đổi state phải `await requestUserInteraction()` trước khi gọi mạng | `hooks/useSupportMcp.js` + `lib/webmcp.js` (ưu tiên `client.requestUserInteraction`, sau đó tới `navigator.modelContext.requestUserInteraction` theo slide, cuối cùng là modal của trang). Từ chối thì throw `Action canceled by user` và không gửi request |
| `/public/llms.txt`: API schema, rate limit, chính sách bảo mật cho agent | `client/public/llms.txt`. Server thực thi rate limit 20 tin/phút/người (trả `429` kèm `Retry-After`) |
| styled-components + phosphor-react → Tailwind CSS Modules + lucide-react | Mọi `*.module.css` dùng `@reference` + `@apply`. Icon dùng `lucide-react`. Không còn CSS-in-JS |

### Sprint 3
| Yêu cầu | Cách làm |
|---|---|
| Gộp `useRealtimeRoom`, Firebase Auth, Change Stream và tool `sendSupportMessage` | Đăng nhập Google → chat 3 phòng → tin đi qua `POST` → MongoDB → Change Stream → Pusher → mọi client. Agent gọi `sendSupportMessage`, có modal xác nhận, rồi tin hiện với nhãn "Gửi qua AI agent · đã duyệt" |
| **Đúng 1 WebSocket** qua 10 tin nhắn | Nút **"Gửi 10 tin thử (kiểm tra WS)"** trong ô soạn tin |
| WCAG 2.2: `aria-live="polite"` | Danh sách tin có `role="log" aria-live="polite" aria-relevant="additions"`. Có skip link, focus 3px, vùng bấm ≥ 44px, `<dialog>` native |
| Test duyệt tin do agent khởi tạo | Agent panel (bên phải, hoặc nút **Agent** trên màn hình nhỏ) |

---

## Cách kiểm chứng (chụp màn hình để nộp)

### A. Đúng 1 WebSocket qua 10 tin nhắn
1. Mở DevTools (F12) → **Network** → bộ lọc **WS**.
2. Tải lại trang, đăng nhập, ở yên một phòng.
3. Bấm **Gửi 10 tin thử (kiểm tra WS)**.
4. Danh sách WS chỉ có **1 kết nối tới `ws-ap1.pusher.com`** đang mở (cột Time hiện *Pending*). Bấm vào kết nối đó → tab **Messages**: 10 frame `chat-message` cùng chạy trên kết nối này.

> Ở chế độ `npm run dev`, React StrictMode cố ý mount 2 lần, nên có thể thấy thêm 1 kết nối **đã đóng** ngay lúc đầu. Đó chính là bằng chứng cleanup chạy đúng. Muốn thấy đúng 1 kết nối từ đầu, chạy `npm run build` rồi `npm run preview` (http://localhost:4173).
>
> Khi đổi phòng: kết nối cũ đóng, kết nối mới mở, nên vẫn chỉ 1 kết nối hoạt động.

### B. Agent khởi tạo tin, cần người duyệt
1. Ở Agent panel, mục **sendSupportMessage**: chọn `support`, bấm **Kháng nghị hợp lệ** → **Gọi tool**.
2. Modal hiện ra, focus nằm sẵn ở nút **Từ chối**. Chụp màn hình modal.
3. **Từ chối** (hoặc Esc): panel báo `Action canceled by user` và không có tin nào được gửi (tab Network không có request POST).
4. Làm lại và bấm **Đồng ý đăng**: tin hiện trong phòng `#support` với nhãn **🤖 Gửi qua AI agent · đã duyệt**.
5. Thử preset **Prompt injection**: modal hiển thị nguyên văn nội dung đáng ngờ để bạn từ chối.
6. Chọn roomId `admin-secret`: tool bị chặn ngay, không hiện modal.

### C. Tool chỉ đọc
Mục **searchEvidenceClips** → chọn Himass → **Gọi tool**. Kết quả JSON hiện ngay, không cần duyệt.

### D. aria-live
- Bật **NVDA** (Windows, miễn phí) hoặc **Narrator** (Win + Ctrl + Enter). Mở 2 cửa sổ trình duyệt đăng nhập 2 tài khoản rồi nhắn từ cửa sổ kia: trình đọc sẽ đọc tin mới mà không cắt ngang.
- Hoặc DevTools → **Elements**, chọn khung tin nhắn → tab **Accessibility**: thấy `role: log`, `Live region: polite`.
- Lighthouse → Accessibility để chụp điểm.

## Ghi chú về WebMCP

`navigator.modelContext` còn là bản draft và đang thay đổi: bản mới của Chrome dùng `inputSchema`, `annotations.readOnlyHint`, gỡ tool bằng `AbortSignal` và có thể đặt ở `document.modelContext`. Code khai báo cả hai dạng (theo slide và theo bản draft mới) nên chạy được trên cả hai.

Khi trình duyệt chưa hỗ trợ WebMCP, `npm run dev` tự cài **shim** (`dev/webmcpShim.js`) để Agent panel đóng vai AI agent gọi tool. Bản build production không có shim. Nếu trình duyệt không hỗ trợ thì các tool không được đăng ký, còn trang vẫn chạy bình thường.
