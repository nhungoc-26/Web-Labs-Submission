import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Promise-based consent gate. `requestConsent(preview)` opens a modal showing
 * the EXACT text that will be stored and resolves true/false. Esc, the close
 * button and "Từ chối" all resolve false — the default is always "no".
 */
export function useConsentGate() {
  const [pending, setPending] = useState(null); // { preview, resolve }
  const pendingRef = useRef(null);
  pendingRef.current = pending;

  const requestConsent = useCallback(
    preview =>
      new Promise(resolve => {
        // Only one consent prompt at a time; a second request is auto-declined.
        if (pendingRef.current) return resolve(false);
        setPending({ preview, resolve });
      }),
    []
  );

  const settle = useCallback(answer => {
    pendingRef.current?.resolve(answer);
    setPending(null);
  }, []);

  const dialog = <ConsentDialog pending={pending} onSettle={settle} />;
  return { requestConsent, dialog };
}

function ConsentDialog({ pending, onSettle }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (pending && !d.open) d.showModal();
    if (!pending && d.open) d.close();
  }, [pending]);

  return (
    <dialog
      ref={ref}
      className="consent"
      aria-labelledby="consent-title"
      aria-describedby="consent-desc"
      onCancel={e => {
        e.preventDefault();
        onSettle(false);
      }}
    >
      {pending && (
        <>
          <h2 id="consent-title">Xác nhận thao tác ghi dữ liệu</h2>
          <p id="consent-desc">
            Một công cụ (<code>draftCommunityAppeal</code>) muốn lưu bản nháp kiến nghị dưới đây. Không có gì được lưu
            nếu bạn không đồng ý.
          </p>
          <dl className="consent-meta">
            <dt>Tuyển thủ</dt>
            <dd>{pending.preview.input.player}</dd>
            <dt>Số clip trích dẫn</dt>
            <dd>{pending.preview.input.reelIds.length}</dd>
            <dt>Bút danh</dt>
            <dd>{pending.preview.input.authorAlias}</dd>
          </dl>
          <pre className="consent-body" tabIndex={0} aria-label="Nội dung bản nháp">
            {pending.preview.body}
          </pre>
          <div className="consent-actions">
            <button type="button" className="btn" autoFocus onClick={() => onSettle(false)}>
              Từ chối
            </button>
            <button type="button" className="btn btn-primary" onClick={() => onSettle(true)}>
              Đồng ý lưu bản nháp
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
