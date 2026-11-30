import { ReelCard } from './ReelCard.jsx';

const SOURCE_HINT = {
  loading: 'Đang tải reels…',
  sample: 'Dữ liệu mẫu (chưa cấu hình VITE_API_URL)',
  empty: 'Server chưa có reel – chạy "npm run seed"',
  offline: 'Không kết nối được server – đang dùng dữ liệu mẫu',
};

// Container 100dvh + scroll-snap-type: y mandatory
export function ReelFeed({ reels, source }) {
  const hint = SOURCE_HINT[source];

  return (
    <main className="reel-feed" aria-label="Handcam POV reels">
      {hint && <p className="reel-feed__hint" role="status">{hint}</p>}
      {reels.map((reel) => (
        <ReelCard key={reel._id} reel={reel} />
      ))}
    </main>
  );
}
