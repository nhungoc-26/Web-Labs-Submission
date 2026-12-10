# AI_FAILURE_AUDIT.md — Nhật ký ảo giác & lỗi của AI

> Homework 3 · UIT S3T Lab 5. Ghi lại mọi chỗ trợ lý AI (dùng khi xây HW1–HW3) đưa ra thông tin sai, lỗi thời
> hoặc code hỏng, cách phát hiện và cách sửa. Mỗi mục có bằng chứng kiểm chứng được (file, lệnh, URL).
>
> **Bạn nên bổ sung các mục của riêng mình** (khi tự chạy/deploy) theo đúng mẫu ở cuối file.

## Tóm tắt

| # | Loại | Mức độ | Bài | Tóm tắt | Trạng thái |
|---|------|--------|-----|---------|-----------|
| F-01 | API lỗi thời (spec drift) | Cao | HW2 | WebMCP: dùng `navigator.modelContext` + `unregisterTool()` như thể là API hiện hành | Đã sửa |
| F-02 | Ảo giác dữ kiện (premise) | Cao | HW1/HW2 | Đề coi telemetry recoil/fps là "bằng chứng"; thực tế án phạt là về stream sniping | Đã xử lý |
| F-03 | Mâu thuẫn nguồn | TB | HW1 | Các báo ghi khác nhau về sự kiện ngày 20/09/2026 | Đã ghi chú |
| F-04 | Dữ liệu không có thật | TB | HW1 | Dự định tạo clip "Day 2 / Day 3" dù Day 3 bị hủy và 2 tuyển thủ bị loại sau Day 1 | Đã sửa |
| F-05 | Phiên bản thư viện | TB | HW1–3 | Mặc định cài bản mới nhất (Mongoose 9) trong khi đề yêu cầu Mongoose 8 | Đã sửa |
| F-06 | Lệnh tooling sai | Thấp | HW1–3 | `node --test test/` báo `MODULE_NOT_FOUND` trên Node 22 | Đã sửa |
| F-07 | Accessibility | TB | HW3 | `role="log"` đặt trên `<ol>` → Lighthouse a11y chỉ 95 | Đã sửa → 100 |
| F-08 | UI/i18n | Thấp | HW2 | Dấu tiếng Việt vỡ trong `<pre>` dùng font monospace | Đã sửa |
| F-09 | React key trùng | Thấp | HW2 | Key nhật ký tool ghép từ timestamp → có thể trùng trong cùng 1 ms | Đã sửa |
| F-10 | Test sai, không phải code sai | Thấp | HW2/HW3 | 3 lỗi trong test harness (coroutine không await, `getByTestId` trùng, alias mock) | Đã sửa |
| F-11 | Giả định môi trường | TB | HW1–3 | Giả định `mongodb-memory-server` tải được `mongod` | Đã xử lý |
| F-12 | Regex không tính tiếng Việt | TB | HW2 | "ban tổ chức" bị hiểu là "ban" (cấm) → nhận sai ý định chat | Đã sửa |

---

## Chi tiết

### F-01 · WebMCP API đã thay đổi (spec drift)
- **AI đã khẳng định:** đăng ký tool bằng `navigator.modelContext.registerTool(tool)` và gỡ bằng `navigator.modelContext.unregisterTool(name)` — đúng như slide đề bài.
- **Thực tế (kiểm chứng 09/12/2026):** spec hiện tại đặt `ModelContext` trên `document.modelContext`; Chrome đánh dấu `navigator.modelContext` là deprecated từ Chrome 150; hướng dẫn của Chrome nói WebMCP **không** có `unregisterTool()` mà gỡ tool bằng `AbortSignal` truyền vào `registerTool(tool, { signal })`.
  Nguồn: <https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools>, <https://developer.chrome.com/docs/ai/webmcp/imperative-api>, <https://webmachinelearning.github.io/webmcp/>.
- **Phát hiện bằng:** tra cứu tài liệu chính thức trước khi viết hook, không tin trí nhớ của model.
- **Sửa:** `lab5/homework/hw2/client/src/webmcp/useWebMcpTools.js` — giữ guard `'modelContext' in navigator` (yêu cầu đề), thêm fallback `document.modelContext`; `await registerTool(tool, { signal })`; cleanup vừa `controller.abort()` vừa gọi `unregisterTool()` nếu tồn tại. Dev shim cũng mô phỏng `{ signal }`.
- **Kiểm chứng:** e2e Playwright với StrictMode (mount → unmount → mount): không lỗi "already registered", 3 tool đăng ký đúng.

### F-02 · Tiền đề "telemetry chứng minh vô tội" không khớp sự thật
- **Rủi ro ảo giác:** đề yêu cầu so sánh telemetry (fps, recoil, desync) với ban log — dễ khiến AI bịa ra số liệu "chứng minh" hai tuyển thủ trong sạch.
- **Thực tế:** KRAFTON công bố ngày 23/09/2026 rằng lý do là **stream sniping / dùng thông tin bên ngoài** trong PUBG Asia Stars 2026 (Tuổi Trẻ News 24/09/2026; Ace Esports Insiders). Recoil/fps không thể xác nhận hay bác bỏ cáo buộc đó. Không có server ban-log timestamp nào được công khai.
- **Sửa:** mọi telemetry/clip đánh dấu `synthetic: true` / `demo: true`; HUD, tool output và `llms.txt` đều kèm `caveat`; `compareBanTimeline` ghi rõ `granularity: 'day'` và chỉ dùng ngày công bố từ báo chí.

### F-03 · Nguồn tin mâu thuẫn về ngày 20/09/2026
- Ace Esports Insiders: Day 3 bị hủy ngày 20/09. Tuổi Trẻ: ngày 20/09 KRAFTON thừa nhận công bố vội. Một trang tổng hợp khác ghi bài gốc "ngày 9/9/2026" (không khớp các nguồn chính).
- **Sửa:** `caseData.js` ghi cả hai sự kiện kèm trường `note` nêu rõ mâu thuẫn; bỏ nguồn tổng hợp không đáng tin.

### F-04 · Clip cho stage không tồn tại
- **AI dự định:** tag clip theo `Day 1 / Day 2 / Day 3`.
- **Thực tế:** Day 3 bị hủy; Himass & TanVuu bị loại (thay bằng Taikonn, Hoangf) trước các trận còn lại.
- **Sửa:** `CLIP_STAGES = ['PNC 2025', 'Asia Stars 2026 · Day 1']`.

### F-05 · Phiên bản Mongoose
- `npm view mongoose version` → `9.x`. Đề yêu cầu **Mongoose 8**. Pin `"mongoose": "^8.18.0"` ở cả 3 server.
- Tương tự: Express pin `^5.1.0` (đề: Express 5); Firebase JS SDK `^12` thỏa "v10+" và chỉ dùng API modular.

### F-06 · `node --test test/` lỗi trên Node 22
- Lỗi: `MODULE_NOT_FOUND` (Node 22 coi đối số là file). **Sửa:** `node --test "test/**/*.test.js"`.

### F-07 · Lighthouse Accessibility 95 → 100
- Audit fail: `aria-allowed-role`, `listitem` do `<ol role="log">` (role ghi đè ngữ nghĩa list nên `<li>` mồ côi).
- **Sửa:** bọc `<ol>` trong `<div role="log" aria-live="polite">`. Lighthouse 12 sau sửa: **Accessibility 100, Best Practices 100**.

### F-08 · Dấu tiếng Việt vỡ trong hộp thoại consent
- Font monospace không có glyph tổ hợp → "đê`nghị". **Sửa:** `.consent-body` dùng Inter/system-ui.

### F-09 · React key trùng
- `key={a.at + a.tool + a.phase}` có thể trùng khi 2 sự kiện cùng ms. **Sửa:** id tăng dần (`useRef` counter).

### F-10 · Lỗi trong test harness (không phải lỗi sản phẩm)
1. Playwright Python: `pg.evaluate(...)` không được `await` nên không chạy → dùng `asyncio.create_task`.
2. Vitest: `getByTestId` khi có 2 consumer → `getAllByTestId`.
3. Alias mock Firebase chỉ khớp `lib/firebase.js`, bỏ sót `./firebase.js` → regex theo tên file.
- Bài học: khi test đỏ, xác định lỗi nằm ở code hay ở test trước khi "sửa" code.

### F-11 · `mongodb-memory-server` không tải được mongod trong sandbox
- `fastdl.mongodb.org` bị chặn (403). **Xử lý:** integration test tự `skip` kèm lý do; logic cốt lõi (idempotent `$inc`, change stream reopen bằng resume token, Bearer guard 401) có unit test với fake model chạy offline. Trên máy có mạng, integration test chạy với MongoDB thật (replica set cho Change Streams).

### F-12 · Regex nhận diện ý định không tính tới tiếng Việt
- **AI đã sinh ra:** `/(timeline|…|ban\b|án)/i` để bắt ý định "so sánh timeline".
- **Thực tế:** "ban tổ chức" (tiếng Việt) khớp `ban\b`, và "án" khớp bên trong nhiều từ khác → câu soạn kiến nghị bị hiểu thành câu hỏi timeline.
- **Phát hiện bằng:** chạy thử thủ công trên giao diện chat (10/12/2026).
- **Sửa:** `hw2/client/src/components/ChatCopilot.jsx` — chỉ dùng cụm từ đầy đủ: `timeline|dòng thời gian|so sánh|mốc thời gian|án phạt|lệnh cấm|ban log`.
- **Kiểm chứng sau sửa:** "soạn kiến nghị cho Himass: Mong ban tổ chức…" mở hộp thoại consent.

---

## Kiểm tra bí mật (zero hardcoded secrets)

```bash
# Không được có kết quả nào ngoài .env.example
git grep -nE "(PRIVATE KEY-----[A-Za-z0-9+/]|AIza[0-9A-Za-z_-]{35}|mongodb\+srv://[^<]*:[^<]*@)" -- . ':!*.env.example'
git ls-files | grep -E '(^|/)\.env$' && echo "LEAKED .env!" || echo "OK: no .env tracked"
```

## Mẫu mục mới

```md
### F-XX · <tiêu đề>
- **AI đã khẳng định / sinh ra:** …
- **Thực tế:** … (nguồn/lệnh kiểm chứng)
- **Phát hiện bằng:** test / review / tài liệu / runtime error
- **Sửa:** file + mô tả
- **Kiểm chứng sau sửa:** lệnh/test/screenshot
```
