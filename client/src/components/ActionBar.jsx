import { useState } from 'react';
import { PetitionIcon, CommentIcon, ShareIcon } from './icons.jsx';

const nf = new Intl.NumberFormat('vi-VN', { notation: 'compact' });

// Thay MUI v4 (IconButton, Badge…) bằng <button> semantic + SVG inline.
export function ActionBar({ reel, petition }) {
  const [shareMsg, setShareMsg] = useState('');
  const { count, pending, sent, error, endorse } = petition;

  async function handleShare() {
    const url = `${location.origin}/?reel=${reel._id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: reel.caption, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareMsg('Đã sao chép liên kết');
        setTimeout(() => setShareMsg(''), 2000);
      }
    } catch {
      /* người dùng huỷ chia sẻ */
    }
  }

  return (
    <div className="action-bar">
      {/* Không disable khi đang gửi: cho phép click dồn dập để kiểm tra $inc */}
      <button
        type="button"
        className={`icon-btn ${sent > 0 ? 'icon-btn--active' : ''}`}
        onClick={endorse}
        aria-label={`Ký kiến nghị cho ${reel.player}, hiện có ${count} chữ ký`}
        aria-describedby={`petition-status-${reel._id}`}
      >
        <PetitionIcon filled={sent > 0} />
        <span className="icon-btn__count" aria-hidden="true">{nf.format(count)}</span>
      </button>

      <button type="button" className="icon-btn" aria-label="Bình luận">
        <CommentIcon />
        <span className="icon-btn__count" aria-hidden="true">0</span>
      </button>

      <button type="button" className="icon-btn" onClick={handleShare} aria-label="Chia sẻ">
        <ShareIcon />
      </button>

      <span id={`petition-status-${reel._id}`} className="sr-only" role="status" aria-live="polite">
        {error ? `Lỗi: ${error}` : pending > 0 ? `Đang gửi ${pending} chữ ký` : shareMsg}
      </span>
      {pending > 0 && <span className="pill pill--pending" aria-hidden="true">+{pending} đang gửi</span>}
      {error && <span className="pill pill--error" aria-hidden="true">{error}</span>}
      {shareMsg && <span className="toast" aria-hidden="true">{shareMsg}</span>}
    </div>
  );
}
