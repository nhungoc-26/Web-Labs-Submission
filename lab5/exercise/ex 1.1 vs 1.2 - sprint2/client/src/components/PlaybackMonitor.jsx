import { useEffect, useState } from 'react';

// ============================================================
// SPRINT 2 – Verification metric: auto-pause khi cuộn nhanh
// Đếm số <video> đang phát tại mọi thời điểm.
// - Sự kiện play/pause của media KHÔNG bubble -> nghe ở pha capture.
// - "Đỉnh" = số video phát cùng lúc lớn nhất từng ghi nhận.
//   Cuộn nhanh liên tục mà đỉnh vẫn là 1 => không có media nền.
// ============================================================

function countPlaying() {
  return [...document.querySelectorAll('video')].filter((v) => !v.paused && !v.ended).length;
}

export function PlaybackMonitor() {
  const [playing, setPlaying] = useState(0);
  const [peak, setPeak] = useState(0);

  useEffect(() => {
    function update() {
      const n = countPlaying();
      setPlaying(n);
      setPeak((p) => Math.max(p, n));
      if (n > 1) console.warn(`⚠️ ${n} video đang phát cùng lúc`);
    }
    const events = ['play', 'playing', 'pause', 'ended'];
    events.forEach((e) => document.addEventListener(e, update, true));
    update();
    return () => events.forEach((e) => document.removeEventListener(e, update, true));
  }, []);

  const ok = peak <= 1;

  return (
    <div className={`hud ${ok ? 'hud--ok' : 'hud--bad'}`} role="status" aria-live="polite">
      <span>▶ Đang phát: <strong>{playing}</strong></span>
      <span>Đỉnh: <strong>{peak}</strong></span>
      <span>{ok ? '✅ Không có media nền' : '❌ Có video nền đang chạy'}</span>
      <button type="button" className="hud__reset" onClick={() => setPeak(countPlaying())}>
        Reset
      </button>
    </div>
  );
}
