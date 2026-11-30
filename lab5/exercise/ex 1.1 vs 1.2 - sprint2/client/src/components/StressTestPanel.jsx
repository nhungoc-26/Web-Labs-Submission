import { useRef, useState } from 'react';
import { API_URL, endorseReel, fetchReel } from '../lib/api.js';

// ============================================================
// SPRINT 2 – Stress test: bắn N PATCH /endorse ĐỒNG THỜI
// rồi so sánh: (sau - trước) phải đúng bằng số request thành công.
// Nếu server dùng read-modify-write (findById + save) thì sẽ thiếu.
// ============================================================
export function StressTestPanel({ reels }) {
  const dialogRef = useRef(null);
  const openerRef = useRef(null);
  const [reelId, setReelId] = useState(reels[0]?._id ?? '');
  const [n, setN] = useState(100);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  function open() {
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
    openerRef.current?.focus(); // trả focus về nút đã mở
  }

  async function run() {
    setRunning(true);
    setResult(null);
    try {
      const before = (await fetchReel(reelId)).endorsements;
      const t0 = performance.now();
      const settled = await Promise.allSettled(
        Array.from({ length: n }, () => endorseReel(reelId))
      );
      const ms = Math.round(performance.now() - t0);
      const ok = settled.filter((s) => s.status === 'fulfilled').length;
      const after = (await fetchReel(reelId)).endorsements;
      setResult({ before, after, ok, failed: n - ok, ms, pass: after - before === ok });
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <button ref={openerRef} type="button" className="stress-fab" onClick={open}>
        🧪 Stress test
      </button>

      <dialog ref={dialogRef} className="stress" aria-labelledby="stress-title" onClose={() => openerRef.current?.focus()}>
        <h2 id="stress-title">Stress test bộ đếm kiến nghị</h2>

        {!API_URL ? (
          <p className="stress__note">
            Cần chạy server (Ex 1.2) và đặt <code>VITE_API_URL</code> trong <code>client/.env</code>.
          </p>
        ) : (
          <>
            <label className="stress__field">
              Reel
              <select value={reelId} onChange={(e) => setReelId(e.target.value)}>
                {reels.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.player} · {r.map} · {r.caption.slice(0, 30)}
                  </option>
                ))}
              </select>
            </label>

            <label className="stress__field">
              Số click đồng thời
              <input
                type="number"
                min={1}
                max={500}
                value={n}
                onChange={(e) => setN(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}
              />
            </label>

            <button type="button" className="stress__run" onClick={run} disabled={running}>
              {running ? 'Đang bắn…' : `Bắn ${n} PATCH cùng lúc`}
            </button>

            <div role="status" aria-live="polite">
              {result?.error && <p className="stress__fail">Lỗi: {result.error}</p>}
              {result && !result.error && (
                <dl className="stress__result">
                  <dt>Trước</dt><dd>{result.before}</dd>
                  <dt>Request thành công</dt><dd>{result.ok} / {n} ({result.failed} lỗi)</dd>
                  <dt>Sau</dt><dd>{result.after}</dd>
                  <dt>Kỳ vọng</dt><dd>{result.before + result.ok}</dd>
                  <dt>Thời gian</dt><dd>{result.ms} ms</dd>
                  <dt>Kết quả</dt>
                  <dd className={result.pass ? 'stress__pass' : 'stress__fail'}>
                    {result.pass ? '✅ PASS – không mất chữ ký nào' : '❌ FAIL – có race condition'}
                  </dd>
                </dl>
              )}
            </div>
          </>
        )}

        <button type="button" className="stress__close" onClick={close}>Đóng</button>
      </dialog>
    </>
  );
}
