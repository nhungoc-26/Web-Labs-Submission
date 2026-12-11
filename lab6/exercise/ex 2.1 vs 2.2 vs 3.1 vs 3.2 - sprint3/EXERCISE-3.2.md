# Exercise 3.2 – Job-Winning Web Developer Skills 2026: tự đánh giá qua Lab 6

> Số liệu dưới đây lấy từ slide của bài (Stack Overflow 2026, GitHub Octoverse 2026, State of JS/React,
> phân tích tuyển dụng Stanford 08/2026). Khi đưa vào CV/báo cáo nên dẫn nguồn gốc của từng con số.

## 1. Những gì AI đã "thương mại hoá" (không còn là lợi thế)

- CRUD JS không type, clone CSS, `useEffect` boilerplate → AI sinh được trong vài giây.
- "Vibe coding": nhận code LLM mà không hiểu kiến trúc. Slide nêu 69,3% dev thường gặp code AI *trông đúng nhưng sai* — chính Lab 6 cũ có ví dụ: `ReactDOM.render` trên React 19, `useEffect([user, username])`, package Node `form-data` trong browser, typo `postDat`.
- Theo slide, tuyển dụng entry-level (22–25 tuổi) ở vị trí phần mềm chịu ảnh hưởng AI giảm 19% → nhà tuyển dụng cần người **kiểm chứng** được code.

**Kết luận:** giá trị nằm ở khả năng *chứng minh* code đúng (type, test, audit, a11y, bảo mật), không ở tốc độ gõ code.

## 2. Đối chiếu 6 differentiator với bằng chứng trong repo

| # | Differentiator | Bằng chứng trong Lab 6 | Mức hiện tại | Gap / hành động |
|---|---|---|---|---|
| 1 | Strict typing & runtime schemas | `strict` + `noUncheckedIndexedAccess`; Zod 4 là nguồn type ở cả client (`schemas.ts`) và server (`SignRequestSchema`, `CreatePostSchema`); Pusher payload được `safeParse` trước khi vào state | Tốt | Chia sẻ schema client↔server qua 1 package chung thay vì copy |
| 2 | Modern component architecture | React 19 `createRoot`, `<AuthContext value>` (React 19), native `<dialog>`, `useId`, Vite | Khá | Chưa có Server Components / Next.js 16 → port feed sang Next.js App Router, tách server/client component |
| 3 | Robust backend & security | Firebase ID token `checkRevoked`, presigned URL ≤300s bind Content-Type, multer 2.5 + magic bytes, helmet, CORS allowlist, JSON body 16kb, chặn `mediaUrl` ngoài CDN, nâng Mongoose 9 vì advisory driver | Tốt | Slide nhấn PostgreSQL (57,9%) – repo dùng MongoDB → làm 1 bản Postgres + Drizzle; thêm rate limit, CSRF nếu chuyển sang cookie session |
| 4 | CI/CD & observability | GitHub Actions 4 gate + E2E Playwright, chạy local bằng `npm test` + `npm run audit` | Khá | Chưa có Sentry/OpenTelemetry → thêm `@sentry/react` + OTel cho Express, theo dõi lỗi production |
| 5 | AI verification discipline | Agent bị chặn bởi `isStepCount(20)` + `toolApproval`; test chứng minh agent không ghi file khi chưa duyệt; mọi fix đi kèm test (AGENTS.md) | Tốt | Đo tỉ lệ patch AI bị từ chối / phải sửa để có số liệu thật |
| 6 | MCP tooling & accessibility | MCP server v2 tự viết (2 tool, structuredContent, isError, Origin 403), ESLint jsx-a11y strict, `aria-pressed`, label, progressbar, `prefers-reduced-motion` | Tốt | Thêm axe-core vào E2E; kiểm tra contrast & target size (WCAG 2.2 SC 2.5.8) |

## 3. Kế hoạch 8 tuần

| Tuần | Mục tiêu | Sản phẩm chứng minh |
|---|---|---|
| 1–2 | Next.js 16 App Router + RSC cho feed | Repo + bài viết ngắn về ranh giới server/client |
| 3–4 | PostgreSQL + Drizzle, migration, index | So sánh query plan Mongo vs Postgres cho feed |
| 5 | Observability: Sentry + OpenTelemetry | Dashboard lỗi + trace một request upload |
| 6 | a11y nâng cao: axe-core trong Playwright, WCAG 2.2 AA checklist | Báo cáo audit trước/sau |
| 7 | MCP: thêm tool `audit_bundle_secrets` quét `dist/` + publish package | npm package + README |
| 8 | Portfolio: case study Lab 6 "từ legacy tới production" | Link GitHub có CI xanh, demo video 3 phút |

## 4. Câu trả lời mẫu khi phỏng vấn

> "Tôi dùng AI để sinh code, nhưng mọi thay đổi phải qua `tsc --strict`, Zod ở biên hệ thống,
> test tái hiện bug, và một MCP server tôi tự viết để chặn secret và lỗi WCAG trong CI.
> Agent QA của tôi bị giới hạn 20 bước và không được ghi file nếu tôi chưa duyệt."
