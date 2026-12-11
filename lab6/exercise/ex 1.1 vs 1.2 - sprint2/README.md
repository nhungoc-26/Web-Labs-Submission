# Sprint 2 – Signed Direct Media Upload Pipeline (không GridFS)

Gộp **Exercise 1.1** (thay GridFS bằng presigned storage), **Exercise 1.2** (Express 5 signing API & multer 2.x security) và **Sprint 2**. Ảnh bằng chứng được tải **thẳng** từ trình duyệt lên Cloudflare R2 hoặc Cloudinary bằng URL có chữ ký. Express chỉ ký URL và lưu metadata (caption + CDN URL) vào MongoDB.

```
├── client/   # Bảng tin Sprint 1 + <ImageUpload /> (XHR progress) + lưu bài sau khi upload
└── server/   # Ex 1.2 – Express 5 + Mongoose 9: /api/v2/media/sign, /api/v2/posts, multer 2.5
```

```
Browser ──(1) POST /api/v2/media/sign {contentType,size} + Bearer ID token──▶ Express 5
        ◀── { uploadUrl (≤300s), headers | fields, publicUrl } ─────────────────
Browser ──(2) PUT/POST binary ──────────────────────────────────▶ R2 / Cloudinary
Browser ──(3) POST /api/v2/posts { caption, mediaUrl } + Bearer ──▶ Express 5 ──▶ MongoDB (chỉ metadata)
                                                                         └──▶ Pusher `post.created` (delta)
```

## Chạy

Cần **Node ≥ 22**, **MongoDB** (local hoặc Atlas), một project **Firebase** (Auth Email/Password + service account) và **R2** hoặc **Cloudinary**.

**Terminal 1 – server**
```bash
cd server
cp .env.example .env        # MONGODB_URI, FIREBASE_*, STORAGE_PROVIDER + R2_* hoặc CLOUDINARY_*
npm install
npm run dev                 # http://127.0.0.1:4000
```

**Terminal 2 – client**
```bash
cd client
cp .env.example .env        # VITE_FIREBASE_* (VITE_API_BASE để trống: Vite proxy /api → :4000)
npm install
npm run dev                 # http://127.0.0.1:5173
```

> Trên Windows PowerShell, dùng `copy .env.example .env` thay cho `cp`.
>
> Client vẫn chạy được khi không có server: app dùng dữ liệu mẫu, còn nút chọn ảnh bị khoá vì upload cần token và API.

## Kiểm chứng (không cần MongoDB / Firebase / R2 thật)

```bash
cd server && npm test       # 14 test: 401, 400 >5MB / sai MIME, link 300s, không lộ secret, chặn .exe giả .png
cd client && npm test       # 9 test
npm run typecheck && npm run lint   # trong từng thư mục
npm audit                   # 0 vulnerabilities
```

Test server dùng token giả và storage signer thật (R2 presigner / Cloudinary SHA-256) nên chạy offline được.

---

## Exercise 1.1 – Vì sao bỏ GridFS

| Vấn đề của GridFS (slide) | Kiến trúc mới | Ở đâu |
|---|---|---|
| `gridfs-stream` bị bỏ, hỏng trên MongoDB Driver v6+ | Không dùng GridFS, MongoDB chỉ giữ metadata | `server/src/models/Post.ts` |
| Chunk BSON 255KB làm nghẽn connection pool, phình RAM | Binary đi thẳng lên object storage, không qua Express | `client/src/lib/api.ts` → `uploadToStorage` |
| Không cache được ở CDN, không có thumbnail | Lưu URL CDN bất biến (`R2_PUBLIC_BASE_URL` / `res.cloudinary.com`) | `server/src/lib/storage.ts` |
| (1) Pre-signed request | `POST /api/v2/media/sign` với MIME + size | `server/src/routes/media.ts` |
| (2) Direct binary transport | R2: presigned `PUT`; Cloudinary: signed params + `FormData` | `client/src/lib/api.ts` |
| (3) Lightweight metadata persistence | `POST /api/v2/posts { caption, mediaUrl }` | `server/src/routes/posts.ts` |

## Exercise 1.2 – Express 5 Signing API & Multer v2.5 Security

| Yêu cầu | Ở đâu |
|---|---|
| Bỏ callback Mongoose + cờ `useNewUrlParser` / `useUnifiedTopology` | `server/src/index.ts` → `await mongoose.connect(env.MONGODB_URI)` |
| Async/await không try/catch, Express 5 tự chuyển lỗi | `server/src/routes/*.ts`, `middleware/error.ts` (ZodError → 400, MulterError → 400/413) |
| Schema `authorUid`, `mediaUrl`, `caption`, `timestamps: true` + compound index | `server/src/models/Post.ts` → `{ createdAt: -1, _id: -1 }`, `{ authorUid: 1, createdAt: -1 }` |
| Bind `ContentType`, `expiresIn ≤ 300s` | `server/src/lib/storage.ts` → `PutObjectCommand({ ContentType, ContentLength })`, `signableHeaders`, `expiresIn: 300` |
| multer ≥ 2.3.0 (GHSA-qvfw-j98x-7q72) | `multer@^2.5.0`, `memoryStorage`, `limits: { fileSize: 5MB, files: 1 }` → `server/src/routes/media.ts` |
| Kiểm tra magic bytes | `server/src/lib/magic.ts` → `sniffImageMime` (JPEG / PNG / WebP) |

## Sprint 2 – Verification Checklist

| Tiêu chí | Test |
|---|---|
| >5MB hoặc MIME sai → HTTP 400 | `400 for payloads over 5MB`, `400 for disallowed MIME types` |
| Thiếu Firebase Bearer token → HTTP 401 | `401 without a Bearer token`, `401 with an invalid token` |
| Bundle client không chứa secret | `… without leaking the API secret`; secret chỉ nằm trong `server/.env` |
| Upload component có progress bar | `client/src/components/ImageUpload.tsx` (`role="progressbar"`, `aria-valuenow`) |
| Lưu bài sau khi upload | `client/src/components/EvidenceUploadForm.tsx` → `POST /api/v2/posts` |

> Slide ghi Mongoose 8, repo dùng **Mongoose 9** vì mọi bản 8.x kéo theo `mongodb` driver dính advisory (GHSA-qmhq-mh7j-xr7c, GHSA-77w5-j825-v4qm, GHSA-c5cf-gf4q-92vj). `npm audit` trên Mongoose 9 ra 0 lỗ hổng, và code không dùng API nào đã bị bỏ.
