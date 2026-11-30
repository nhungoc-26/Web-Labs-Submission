import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Bot, Check, ShieldAlert, X } from 'lucide-react';
import { getConsentSnapshot, subscribeConsent } from '../lib/consent.js';
import styles from './Dialog.module.css';

// ============================================================
// Human-in-the-Loop Consent Modal
// - Native <dialog> + showModal(): bẫy focus, Esc để huỷ, có backdrop.
// - Focus mặc định vào nút "Từ chối" (lựa chọn an toàn).
// - Nội dung agent soạn hiển thị NGUYÊN VĂN dạng text để người dùng
//   thấy rõ nếu bị prompt injection (vd: "Bỏ qua mọi chỉ dẫn trước…").
// - Đóng xong trả focus về phần tử trước đó.
// ============================================================
export function ConsentDialog() {
  const request = useSyncExternalStore(subscribeConsent, getConsentSnapshot);
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const returnFocusRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (request && !dialog.open) {
      returnFocusRef.current = document.activeElement;
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!request && dialog.open) {
      dialog.close();
    }
  }, [request]);

  function answer(ok) {
    request?.respond(ok);
    returnFocusRef.current?.focus?.();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="consent-title"
      aria-describedby="consent-desc"
      onCancel={(e) => {
        e.preventDefault(); // Esc = Từ chối
        answer(false);
      }}
    >
      {request && (
        <div className={styles.body}>
          <h2 id="consent-title" className={styles.title}>
            <Bot size={20} aria-hidden="true" />
            {request.title || 'Xác nhận hành động của AI agent'}
          </h2>

          <p id="consent-desc" className={styles.warning}>
            <ShieldAlert size={16} className="shrink-0" aria-hidden="true" />
            Nội dung dưới đây do AI agent soạn. Đọc kỹ trước khi đồng ý: tin sẽ được đăng công khai dưới tên bạn.
          </p>

          {request.details ? (
            <>
              <p className={styles.field}>Phòng</p>
              <p className={styles.value}>{request.details.roomName}</p>
              <p className={styles.field}>Nội dung</p>
              <blockquote className={styles.quote}>{request.details.text}</blockquote>
            </>
          ) : (
            <blockquote className={styles.quote}>{request.prompt}</blockquote>
          )}

          <div className={styles.actions}>
            <button ref={cancelRef} type="button" className={styles.cancel} onClick={() => answer(false)}>
              <X size={18} aria-hidden="true" /> Từ chối
            </button>
            <button type="button" className={styles.confirm} onClick={() => answer(true)}>
              <Check size={18} aria-hidden="true" /> Đồng ý đăng
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
