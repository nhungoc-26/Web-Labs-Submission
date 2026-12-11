# Web Application Development – Lab 2 · Lab 3 · Lab 4 · Lab 5 · Lab 6

Repo nộp bài gộp toàn bộ Lab 2 đến Lab 6 theo **Slide 34: Complete Continuity Matrix & Repository Submission Tree**.
Mỗi repo cũ được đưa vào một thư mục con và **vẫn giữ nguyên lịch sử commit** (gộp bằng `git subtree add`).

## Continuity Matrix

| Lab | Chủ đề | Nội dung chính | Thư mục |
|-----|--------|----------------|---------|
| **Lab 2** | Foundations & Synchronous State | Quản lý state đồng bộ, cấu trúc UI component, luồng dữ liệu reactive (mini-React tự viết, state machine, TypeScript) | [`lab2/`](lab2) |
| **Lab 3** | Asynchronous Hooks & REST APIs | Custom hook bất đồng bộ, gọi REST API, điều phối side-effect (AbortController, 4-state UI, chống race condition) | [`lab3/`](lab3) |
| **Lab 4** | Full-Stack Contracts & Defense | Code contract end-to-end, React Router, Express + Mongoose 8, WCAG 2.2 AA, đồng hồ zero-drift | [`lab4/`](lab4) |
| **Lab 5** | Reducers, Real-time & Agentic Web | `useReducer` thuần + tách Context, pagination zero-effect, container queries, Sprint 1 evidence dashboard; reels 100dvh + IntersectionObserver, Express 5 + Mongoose 8 `$inc` nguyên tử (Sprint 2); Pusher không leak WebSocket, Change Streams, Firebase token, WebMCP tool + human-in-the-loop, `llms.txt` (Sprint 3) | [`lab5/`](lab5) |
| **Lab 6** | Production Hygiene, Media Pipeline & Dev Agents | React 19 `createRoot`, TS strict + Zod, Firebase modular, `<dialog>` + `useId`, `usePusherDelta` dedupe `_id` (Sprint 1); presigned upload R2/Cloudinary thay GridFS, Express 5 signing API, multer 2.5 + magic bytes (Sprint 2); MCP server v2 `check_env_leaks` / `audit_wcag_buttons`, `ToolLoopAgent` + Playwright/DevTools MCP, `AGENTS.md` + CI gates (Sprint 3) | [`lab6/`](lab6) |

## Repository Submission Tree

```
repository-root/
├── project-rules.md          # Team coding standards & lint rules
├── TASK_DECOMPOSITION.md     # Sprint planning & work breakdown
├── AI_FAILURE_AUDIT.md       # Documented AI hallucinations & manual fixes
├── .env.example              # Environment variable template without secrets
├── README.md
├── lab2/
│   ├── exercise/   ← nhungoc-26/lab-2_Exercise   (Exercise 1–3)
│   └── homework/   ← nhungoc-26/Homework-        (HW1–HW3)
├── lab3/
│   ├── exercise/   ← nhungoc-26/lab3             (Ex1–Ex3)
│   └── homework/   ← nhungoc-26/lab3_HW          (HW1–HW3)
├── lab4/
│   ├── exercise/   ← nhungoc-26/lab4_ex          (ex 1.2 → ex 1.7)
│   └── homework/   ← bài mới                     (hw1–hw3)
└── lab5/
    ├── exercise/   ← bài mới                     (sprint1 · sprint2 · sprint3)
    │   ├── ex 0.1 vs 0.2 - sprint1/
    │   ├── ex 1.1 vs 1.2 - sprint2/
    │   └── ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/
    └── homework/   ← (chưa có)
└── lab6/
    └── exercise/   ← bài mới                     (sprint1 · sprint2 · sprint3)
        ├── ex 0.1 vs 0.2 - sprint1/
        ├── ex 1.1 vs 1.2 - sprint2/
        └── ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/
```

## Chạy một bài bất kỳ

Mỗi bài là một project Vite độc lập, nên phải `cd` vào đúng thư mục của bài đó trước khi chạy:

```bash
cd lab4/homework/hw3
npm install
npm run dev
```

Riêng `lab4/homework/hw2`, `lab5/exercise/ex 1.1 vs 1.2 - sprint2`, `lab5/exercise/ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3` và `lab6/exercise/ex 1.1 vs 1.2 - sprint2` có backend Express + MongoDB, xem hướng dẫn trong README của từng bài. `lab6/exercise/ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3` là MCP server + QA agent chạy bằng Node.
Các biến môi trường cần thiết được liệt kê trong [`.env.example`](.env.example).

## Repo gốc

Các repo cũ vẫn được giữ nguyên trên GitHub, repo này chỉ gộp lại để nộp bài:
[lab-2_Exercise](https://github.com/nhungoc-26/lab-2_Exercise) ·
[Homework-](https://github.com/nhungoc-26/Homework-) ·
[lab3](https://github.com/nhungoc-26/lab3) ·
[lab3_HW](https://github.com/nhungoc-26/lab3_HW) ·
[lab4_ex](https://github.com/nhungoc-26/lab4_ex)
