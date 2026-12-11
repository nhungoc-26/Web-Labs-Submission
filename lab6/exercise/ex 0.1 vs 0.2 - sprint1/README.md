# Sprint 1 – #JusticeForHimassTanVuu Social Evidence Feed

Gộp **Exercise 0.1** (React 19 createRoot, TS strict & auth hygiene), **Exercise 0.2** (native FormData, stable keys & delta feed sync) và **Sprint 1**. Evidence Dashboard của Lab 5 được nâng thành bảng tin mạng xã hội: dải Stories cho nhật ký sự việc, form gửi bằng chứng và luồng bài viết có nút Thích / Xác minh / Chia sẻ.

```
src/
├── main.tsx                     # Ex 0.1 – createRoot
├── auth/AuthProvider.tsx        # Ex 0.1 – onAuthStateChanged subscribe 1 lần
├── components/
│   ├── AuthDialog.tsx           # Ex 0.1 – <dialog>, useId + <label htmlFor>, onSubmit, Zod
│   ├── StoriesStrip.tsx         # Sprint 1 – <StoriesStrip />
│   ├── EvidenceUploadForm.tsx   # Sprint 1 – <EvidenceUploadForm /> (shell)
│   ├── PostStream.tsx           # Sprint 1 – <PostStream />, key={post._id}
│   └── PostCard.tsx             # Ex 0.2 – <button aria-pressed aria-label>
├── hooks/
│   ├── usePusherDelta.ts        # Sprint 1 – prepend + dedupe _id, unbind_all/disconnect
│   └── mergePostDelta.ts        # Ex 0.2 – delta-state sync (hàm thuần, có unit test)
├── lib/                         # env.ts (VITE_*), firebase.ts (modular), schemas.ts (Zod), api.ts
├── sampleData.ts                # dữ liệu mẫu khi chưa có API
└── types.ts                     # PostProps, StoryProps
```

## Chạy

Cần **Node ≥ 22**.

```bash
npm install
npm run dev                 # http://127.0.0.1:5173
```

Chưa có server (Sprint 2) thì app tự dùng **dữ liệu mẫu** và hiện thông báo màu vàng. Thích, xác minh và đăng bài khi đó chỉ lưu tạm trên trình duyệt. Muốn đăng nhập thật thì tạo `.env` từ `.env.example` và điền cấu hình Firebase web.

> Trên Windows PowerShell, dùng `copy .env.example .env` thay cho `cp`.

## Kiểm chứng

```bash
npm run typecheck           # tsc strict, 0 lỗi
npm run lint                # ESLint + jsx-a11y strict, cấm <center>, cấm <div onClick>, cấm console.log
npm test                    # 9 test Vitest
npx playwright install chromium   # lần đầu
npm run e2e                 # 3 test Playwright (có API giả lập / không có API)
```

---

## Exercise 0.1 – React 19 createRoot, TS Strict & Auth Hygiene

| Lỗi legacy (slide) | Cách sửa | Ở đâu |
|---|---|---|
| `ReactDOM.render` (p.18), React 19 crash khi mount | `createRoot(container).render(<StrictMode>…)` từ `react-dom/client` | `src/main.tsx` |
| `useEffect([user, username])` (p.5) subscribe lại `onAuthStateChanged` mỗi phím gõ | Subscribe **1 lần** với `[]` và trả về `unsubscribe`; `displayName` chỉ set khi submit đăng ký; input uncontrolled nên gõ phím không re-render | `src/auth/AuthProvider.tsx`, `AuthDialog.tsx` |
| `<center>`, `<Input>` không có label (fail WCAG) | CSS `margin: 0 auto`; mọi input có `<label htmlFor={useId()}>`, lỗi gắn `aria-describedby` + `role="alert"` | `AuthDialog.tsx`, `styles.css` |
| Firebase v8 namespaced | Firebase v10+ modular: `initializeApp`, `getAuth`, `signInWithEmailAndPassword`… | `src/lib/firebase.ts` |

| Yêu cầu (Modern Production Target) | Ở đâu |
|---|---|
| Strict TS interface + Zod schema cho đăng nhập / đăng ký | `src/lib/schemas.ts` → `CredentialsSchema`, `RegistrationSchema`, type lấy bằng `z.infer` |
| Modal `<dialog>` + `<label htmlFor={id}>` với `useId()` | `src/components/AuthDialog.tsx` |
| Form `onSubmit` thay vì `onClick` trên nút | `AuthDialog.tsx`, `EvidenceUploadForm.tsx` đọc `new FormData(e.currentTarget)` |
| Không hardcode secret, chỉ dùng `VITE_*` | `src/lib/env.ts` (Zod validate `import.meta.env`), `vite.config.ts` → `envPrefix: 'VITE_'` |

## Exercise 0.2 – Native FormData, Stable Keys & Delta Feed Sync

| Lỗi legacy (slide) | Cách sửa | Ở đâu |
|---|---|---|
| Package Node `form-data` + tự set boundary multipart | Dùng `FormData` có sẵn của trình duyệt, không set `Content-Type` (dùng ở Sprint 2 `ImageUpload`) | `../ex 1.1 vs 1.2 - sprint2/client/src/lib/api.ts` |
| Typo `postDat` → `ReferenceError` (p.27) | `tsc --strict` bắt mọi biến không tồn tại | `npm run typecheck` |
| Thiếu `key` trong `.map()` (p.23) | `key={post._id}` | `src/components/PostStream.tsx` |
| `console.log` trong JSX ternary, `<div className="post__option">` | Xoá log (ESLint `no-console`), thay bằng `<button type="button">` | `src/components/PostCard.tsx`, `eslint.config.js` |
| Nhận sự kiện Pusher → refetch toàn bộ `/posts` | `mergePostDelta` gộp đúng 1 bài, dedupe theo `_id` | `src/hooks/mergePostDelta.ts` |
| Không cleanup Pusher | `channel.unbind_all()` + `pusher.disconnect()` trong return của `useEffect` | `src/hooks/usePusherDelta.ts` |

## Sprint 1 – Deliverables & Verification

| Tiêu chí | Ở đâu |
|---|---|
| React 19 `createRoot` + `PostProps`, `StoryProps` | `src/main.tsx`, `src/types.ts` |
| `<StoriesStrip />` · `<EvidenceUploadForm />` · `<PostStream />` | `src/components/` |
| Like / Verify / Share là `<button>` có `aria-pressed` + `aria-label` động | `PostCard.tsx` (Share là hành động, không phải nút bật/tắt nên không có `aria-pressed`) |
| `usePusherDelta` prepend + dedupe `_id` | `src/hooks/usePusherDelta.ts`, test `mergePostDelta.test.ts` |
| 0 cảnh báo console, 0 lỗi thiếu key | E2E `feed renders … no console errors` |

> Stories và bài mẫu là nội dung giữ chỗ trung lập, không khẳng định gì về người thật. Nội dung thật do cộng đồng gửi và moderator xác minh.
