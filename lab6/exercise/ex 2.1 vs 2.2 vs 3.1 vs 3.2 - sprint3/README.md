# Sprint 3 – Build Your Own Web-Dev Audit & QA Agent

Gộp **Exercise 2.1** (custom MCP server v2 SDK), **Exercise 2.2** (ToolLoopAgent + Playwright MCP + DevTools MCP), **Exercise 3.1** (AGENTS.md & CI gates), **Exercise 3.2** (kỹ năng web developer 2026) và **Sprint 3**.

```
├── mcp-audit/            # Ex 2.1 – MCP server: check_env_leaks, audit_wcag_buttons
│   └── test/fixtures/planted/   # lỗi cài sẵn để demo (secret + nút không label)
├── qa-agent/             # Ex 2.2 – ToolLoopAgent, isStepCount(20), toolApproval
├── AGENTS.md             # Ex 3.1 – quy tắc cho AI agent
├── .github/workflows/ci.yml   # Ex 3.1 – 4 cổng kiểm tra + E2E
├── .mcp.json             # đăng ký sẵn 3 MCP server cho các IDE / host MCP
└── EXERCISE-3.2.md       # Ex 3.2 – tự đánh giá 6 kỹ năng + kế hoạch 8 tuần
```

## Chạy

Cần **Node ≥ 22**.

**MCP server**
```bash
cd mcp-audit
npm install
npm test                    # 9 test: phát hiện lỗi cài sẵn, isError, stdio JSON-RPC thật, HTTP 403
npm run audit               # cổng CI: quét cả 3 sprint của Lab 6, phải ra 0 finding
```

**Demo bằng MCP Inspector** (chạy trong `mcp-audit`):
```bash
npx @modelcontextprotocol/inspector npx tsx src/stdio.ts
```
Bật **Connect**, vào **Tools**, bật **Edit as JSON**, gọi `check_env_leaks` hoặc `audit_wcag_buttons` với:
```json
{ "path": "ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/mcp-audit/test/fixtures/planted", "exclude": [] }
```
Đường dẫn tính từ `lab6/exercise`, là thư mục gốc mặc định của server khi chạy trong `mcp-audit`. Kết quả trả `isError: true` kèm `structuredContent.findings`. Gọi với `{ "path": ".", "exclude": ["ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/mcp-audit/test/fixtures"] }` sẽ ra `ok: true`, tức là code thật của 3 sprint sạch.

**QA agent**
```bash
cd qa-agent
npm install
npm test                    # 3 test: dừng ở 20 bước, chờ duyệt mới ghi file, chặn đường dẫn ngoài src
cp .env.example .env        # GOOGLE_GENERATIVE_AI_API_KEY (miễn phí ở aistudio.google.com)
npm run qa                  # cần chạy app Sprint 1 trước (npm run dev trong "ex 0.1 vs 0.2 - sprint1")
```

> Trên Windows PowerShell, dùng `copy .env.example .env` thay cho `cp`.

---

## Exercise 2.1 – Custom MCP Server (v2 SDK)

| Yêu cầu | Ở đâu |
|---|---|
| `@modelcontextprotocol/server` (spec 2026-07-28) + `zod/v4`, không dùng v1 `@modelcontextprotocol/sdk` | `mcp-audit/package.json`, `src/server.ts` |
| `server.registerTool(name, { description, inputSchema, outputSchema }, handler)` | `src/server.ts` (thêm `annotations.readOnlyHint`) |
| stdio: stdout chỉ có JSON-RPC, log ra stderr | `src/stdio.ts` dùng `serveStdio`, mọi log là `console.error`; test spawn process thật và `JSON.parse` từng dòng stdout |
| Streamable HTTP: Origin sai → 403, chỉ bind `127.0.0.1` | `src/http.ts` → `originValidationResponse` + `hostHeaderValidationResponse`, `listen(PORT, '127.0.0.1')` |
| Lỗi runtime → `{ isError: true, content: [{ type: 'text', text }] }`, không crash | `makeHandler()` trong `src/server.ts`: đường dẫn ngoài root hoặc không tồn tại vẫn trả `isError` + thông báo để LLM tự sửa |

**`check_env_leaks`** (`src/tools/checkEnvLeaks.ts`): quét AWS/R2 key, PEM private key, Stripe/GitHub/Slack token, `CLOUDINARY_URL`, Google API key, JWT, literal gán cho biến `*secret*|*token*|*api_key*`, biến **`VITE_*SECRET*`** (bị inline vào bundle client) và file `.env` **không** nằm trong `.gitignore`. Secret được che bớt trong báo cáo, chặn path traversal.

**`audit_wcag_buttons`** (`src/tools/auditWcagButtons.ts`): parse TSX bằng TypeScript compiler API, bắt `<div|span onClick>`, `<button>` không có accessible name, input không có label và `<center>`.

## Exercise 2.2 – ToolLoopAgent, Playwright MCP & DevTools MCP

| Yêu cầu | Ở đâu |
|---|---|
| `ToolLoopAgent` + `stopWhen: isStepCount(20)` | `qa-agent/src/index.ts`; test chứng minh dừng đúng 20 step dù model gọi tool mãi |
| `toolApproval: { applyPatch: 'user-approval' }` | `src/index.ts` (terminal hỏi `y/N`), test chứng minh file không đổi khi chưa duyệt |
| Gemini qua `@google/genai` + remote Streamable HTTP MCP | `src/gemini-native.ts` → `mcpToTool()`, `maximumRemoteCalls: 6` |
| Playwright MCP `browser_snapshot` (accessibility tree) | `@playwright/mcp` trong `src/index.ts` |
| Chrome DevTools MCP: LCP/INP, network, console | `chrome-devtools-mcp` trong `src/index.ts` |
| Self-healing: phát hiện, đọc code, đề xuất patch cho người duyệt | `src/repoTools.ts` → `readSource`, `applyPatch` (chỉ sửa trong `src` của Sprint 1 / Sprint 2 client) |

## Exercise 3.1 – AGENTS.md & Verification CI Gates

| Yêu cầu | Ở đâu |
|---|---|
| `AGENTS.md`: setup, lệnh test, code style, boundaries, quy tắc PR | `AGENTS.md` |
| Phạm vi theo thư mục (file gần nhất thắng) | ghi trong `AGENTS.md` |
| 1. `tsc --noEmit` · 2. ESLint · 3. Vitest · 4. Playwright E2E | `.github/workflows/ci.yml` (matrix 5 project + job audit MCP + job E2E) |

> GitHub chỉ chạy workflow ở `.github/workflows` gốc của repo. Muốn CI tự chạy thì copy `ci.yml` ra `<repo>/.github/workflows/lab6-ci.yml`, vì đường dẫn trong file đã viết sẵn tính từ gốc repo.

## Exercise 3.2 – Job-Winning Web Developer Skills 2026

Xem [`EXERCISE-3.2.md`](EXERCISE-3.2.md).

## Sprint 3 – Protocol Verification Criteria

| Tiêu chí | Bằng chứng |
|---|---|
| Phát hiện lỗi cài sẵn, trả JSON-RPC `isError: true` | `mcp-audit/test/fixtures/planted/*` + test `audit.test.ts` + MCP Inspector |
| Output theo `structuredContent` | `AuditOutputSchema` là `outputSchema` của cả 2 tool |
| CI local xanh trước khi bảo vệ | `npm test` ở từng thư mục + `npm run audit` |
| Playwright snapshot audit cho feed Sprint 1 | `qa-agent` (`browser_snapshot`) + E2E trong `ex 0.1 vs 0.2 - sprint1/e2e` |
