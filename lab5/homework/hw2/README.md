# Homework 2 · Agentic WebMCP Evidence & Chat Copilot

Web app giao diện kép: người dùng (Kho bằng chứng + Chat Copilot) **và** AI agent trong trình duyệt (W3C WebMCP).

```
hw2/
├── server/   (mở rộng API của HW1) /api/v2/telemetry · /ban-timeline/compare · /appeals/preview · /appeals/drafts
│   └── src/shared/   schemas.js (Zod) · sanitize.js · appeal.js — nguồn duy nhất, client sync sang
└── client/
    ├── public/llms.txt · public/robots.txt
    └── src/webmcp/   tools.js · useWebMcpTools.js · devShim.js
```

## Chạy local
```bash
cd server && cp .env.example .env && npm install && npm run seed && npm run dev
cd ../client && npm install && npm run dev      # tự chạy sync-shared
```
- Chrome có WebMCP (bật flag / origin trial): badge hiện **"WebMCP: 3 tool đã đăng ký"**.
- Trình duyệt chưa hỗ trợ: mở `http://localhost:5173/?webmcp=shim` rồi đóng vai agent trong Console:
  ```js
  __webmcp.list()
  await __webmcp.call('queryEvidenceTelemetry', { player: 'Himass' })
  await __webmcp.call('compareBanTimeline', { player: 'TanVuu' })
  await __webmcp.call('draftCommunityAppeal', { player: 'Himass', reelIds: ['<id>'], authorAlias: 'fan_01',
    statement: 'Đề nghị công bố đầy đủ bằng chứng và quy định đã gửi cho tuyển thủ.' })   // → hộp thoại đồng ý
  ```

## Kiểm thử
- `cd server && npm test` → 9 unit test: schema strict (key lạ bị từ chối), injection bị từ chối, HTML/ký tự ẩn bị lọc, JSON Schema `additionalProperties:false`, thống kê telemetry, so sánh timeline (clip 17/09 cách ngày công bố án 6 ngày), preview token chống sửa nội dung/hết hạn. Integration (preview → 403 không consent → 409 sửa nội dung → 201) chạy khi có MongoDB.
- E2E (Playwright, đã chạy): 3 tool đăng ký, read-only trả kết quả ngay, injection & key lạ bị chặn, tool ghi **dừng chờ người dùng** và chỉ lưu sau khi bấm "Đồng ý".

## Code contract (đối chiếu Part 2, Slide 31)

| Yêu cầu | Hiện thực |
|---------|-----------|
| `queryEvidenceTelemetry` `readOnlyHint:true` | `tools.js` → `GET /api/v2/telemetry`: fps (mean/sd/min/max, **stabilityPct** ±1 quanh 60), verticalRecoilDeg, syncOffsetMs |
| `compareBanTimeline` `readOnlyHint:true` | → `GET /api/v2/ban-timeline/compare`: đặt từng clip lên timeline chính thức (ngày công bố, có URL nguồn) |
| `draftCommunityAppeal` `readOnlyHint:false`, Zod inputSchema | `shared/schemas.js` `.strict()`; `inputSchema` sinh bằng `z.toJSONSchema`; validate **trước** mọi việc khác |
| Đăng ký trong `useEffect`, `unregisterTool()` khi unmount, guard `'modelContext' in navigator` | `useWebMcpTools.js` — giữ đúng các yêu cầu này **và** hỗ trợ spec mới (`document.modelContext`, `registerTool(tool,{signal})` + `abort()`); xem AI_FAILURE_AUDIT F-01 |
| Human-in-the-loop: mọi write gọi `client.requestUserInteraction()` | `draftCommunityAppeal.execute(input, client)`: không có `requestUserInteraction` ⇒ từ chối; preview không side effect → hộp thoại hiển thị **đúng văn bản sẽ lưu** → chỉ commit khi `approved === true` |
| Zero silent mutations | Server: `/appeals/drafts` đòi `consent.approved` (403) **và** `previewToken` HMAC gắn với nội dung đã xem (409 nếu khác/hết hạn 10 phút); lưu `origin` + `consent.method` để audit |
| Prompt-injection boundaries + sanitization | `shared/sanitize.js`: NFKC, bỏ ký tự điều khiển/zero-width/bidi, bỏ thẻ HTML, giới hạn độ dài, heuristic injection (EN + VI). Chat: tin nghi ngờ bị chặn, không gọi tool nào. Kết quả tool render thành UI có cấu trúc (React escape), không `dangerouslySetInnerHTML`; tool ghi có `untrustedContentHint:true` |
| `/public/llms.txt` + strict `robots.txt` | `llms.txt`: mô tả site, 3 tool + schema, endpoint read-only, chính sách write. `robots.txt`: chặn hoàn toàn crawler huấn luyện (GPTBot, ClaudeBot, CCBot, Google-Extended…), agent do người dùng gọi chỉ đọc trang + llms.txt, cấm `/api/` |

## Deploy
Giống HW1 (`render.yaml` + `client/vercel.json`). Nếu client và API khác domain, đặt `VITE_API_BASE` và thêm vào `client/vercel.json` một rewrite `/api/(.*)` → `https://<api>/api/$1` để đường dẫn trong `llms.txt` vẫn đúng.
