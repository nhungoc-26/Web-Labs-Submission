import { requestConsent } from './consent.js';

// navigator.modelContext (theo slide) – một số bản Chrome mới đặt ở document.modelContext
export function getModelContext() {
  if (typeof navigator !== 'undefined' && navigator.modelContext) return navigator.modelContext;
  if (typeof document !== 'undefined' && document.modelContext) return document.modelContext;
  return null;
}

// ============================================================
// HUMAN-IN-THE-LOOP: hỏi người dùng TRƯỚC khi tool gửi request mạng.
// Thứ tự ưu tiên:
// 1. client.requestUserInteraction(callback) – tham số thứ 2 của execute()
//    theo bản draft WebMCP: trình duyệt tạm dừng agent, chạy callback
//    (mở modal của trang) rồi trả kết quả về.
// 2. navigator.modelContext.requestUserInteraction({ type: 'confirm', prompt })
//    – đúng dạng code trên slide.
// 3. Không có API nào ở trên -> tự mở modal của trang.
// ============================================================
export async function confirmAgentAction(client, { title, prompt, details }) {
  const showPageDialog = () => requestConsent({ title, prompt, details });

  if (typeof client?.requestUserInteraction === 'function') {
    return Boolean(await client.requestUserInteraction(showPageDialog));
  }

  const mc = getModelContext();
  if (typeof mc?.requestUserInteraction === 'function') {
    const result = await mc.requestUserInteraction({ type: 'confirm', prompt });
    return result === true || result?.confirmed === true;
  }

  return showPageDialog();
}
