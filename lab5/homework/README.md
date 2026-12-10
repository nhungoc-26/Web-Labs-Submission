# Lab 5 – Homework (Take-home Capstone)

Mỗi bài là một project độc lập gồm `server/` (Express 5 + Mongoose 8) và `client/` (React 19 + Vite). Chạy `npm install` rồi `npm run dev` trong từng thư mục.

| Bài | Thư mục | Nội dung |
|-----|---------|----------|
| HW1 | [`hw1/`](hw1/README.md) | #JusticeForHimassTanVuu Telemetry Reels: reels 100dvh + IntersectionObserver, HUD CSS marquee, lọc derived + AbortController, endorse idempotent `$inc` (409) |
| HW2 | [`hw2/`](hw2/README.md) | Agentic WebMCP Evidence & Chat Copilot: 3 tool (Zod), consent `requestUserInteraction`, llms.txt + robots.txt, chống prompt injection |
| HW3 | [`hw3/`](hw3/README.md) | Multi-Room Real-Time Chat: scoped Change Streams → Pusher (1 WebSocket), Firebase Google + Bearer guard 401, @container drawer, WCAG 2.2 AA, [AI_FAILURE_AUDIT.md](hw3/AI_FAILURE_AUDIT.md), [DEPLOY.md](hw3/DEPLOY.md) |

## Kiểm thử

| | Test | Build | Kiểm tra thêm |
|---|---|---|---|
| HW1 | server 4/4 | ✓ | Playback đo được 60 fps |
| HW2 | server 13/13 | ✓ | E2E: 3 tool đăng ký, chặn injection, consent → commit |
| HW3 | server 8/8 · client 2/2 | ✓ | Lighthouse a11y 100, contrast ≥ 6.41:1, 1 WebSocket Pusher |

Integration test với MongoDB thật tự chạy khi `mongodb-memory-server` tải được mongod.
