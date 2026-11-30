// Thay thế thư viện react-ticker (đã ngừng phát triển) bằng CSS @keyframes thuần.
// Nội dung được nhân đôi để vòng lặp liền mạch; chỉ animate `transform`
// (GPU compositing) nên giữ được 60fps.
export function Marquee({ text }) {
  return (
    <div className="marquee">
      {/* Bản đọc cho screen reader (không chạy) */}
      <span className="sr-only">{text}</span>
      <div className="marquee__track" aria-hidden="true">
        <span className="marquee__item">{text}</span>
        <span className="marquee__item">{text}</span>
      </div>
    </div>
  );
}
