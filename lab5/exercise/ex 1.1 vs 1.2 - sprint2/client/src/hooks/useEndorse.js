import { useState } from 'react';
import { endorseReel } from '../lib/api.js';

// ============================================================
// Bộ đếm kiến nghị phía client, chịu được nhiều click đồng thời.
// - Mỗi click gửi 1 PATCH riêng, KHÔNG chặn click kế tiếp.
// - Số hiển thị = số server đã xác nhận + số request đang bay.
// - Response có thể về KHÔNG theo thứ tự -> lấy Math.max để số
//   không bao giờ bị lùi (response cũ về sau không ghi đè số mới).
// - Request lỗi: giảm pending -> số tự "rollback", không cần trừ tay.
// ============================================================
export function useEndorse(reelId, initialCount = 0) {
  const [confirmed, setConfirmed] = useState(initialCount);
  const [pending, setPending] = useState(0);
  const [sent, setSent] = useState(0);
  const [error, setError] = useState('');

  async function endorse() {
    setPending((p) => p + 1);
    setSent((s) => s + 1);
    setError('');
    try {
      const updated = await endorseReel(reelId);
      setConfirmed((c) =>
        updated ? Math.max(c, updated.endorsements) : c + 1 // không có API: đếm cục bộ
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setPending((p) => p - 1);
    }
  }

  return { count: confirmed + pending, pending, sent, error, endorse };
}
