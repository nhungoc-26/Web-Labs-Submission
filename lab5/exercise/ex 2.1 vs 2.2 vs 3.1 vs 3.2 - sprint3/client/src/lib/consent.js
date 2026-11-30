// ============================================================
// Kho "yêu cầu xác nhận" dùng chung cho mọi tool làm THAY ĐỔI STATE.
// requestConsent() trả về Promise<boolean>: true = người dùng đồng ý.
// <ConsentDialog> đọc kho này qua useSyncExternalStore và hiện modal.
// Mỗi lúc chỉ có 1 yêu cầu: yêu cầu thứ 2 khi đang chờ bị từ chối ngay,
// tránh agent dồn nhiều hộp thoại để người dùng bấm nhầm.
// ============================================================
let current = null;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

export function requestConsent({ title, prompt, details }) {
  if (current) return Promise.resolve(false);
  return new Promise((resolve) => {
    current = {
      title,
      prompt,
      details,
      respond(ok) {
        current = null;
        emit();
        resolve(Boolean(ok));
      },
    };
    emit();
  });
}

export function subscribeConsent(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getConsentSnapshot() {
  return current;
}
