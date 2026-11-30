import { useEffect, useRef, useState } from 'react';
import { Marquee } from './Marquee.jsx';
import { ActionBar } from './ActionBar.jsx';
import { useEndorse } from '../hooks/useEndorse.js';
import { PlayIcon, VolumeOffIcon, VolumeOnIcon } from './icons.jsx';

export function ReelCard({ reel }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [muted, setMuted] = useState(true); // autoplay chỉ được phép khi muted
  const [paused, setPaused] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Sprint 2: UI nối với PATCH /api/v2/reels/:id/endorse
  const petition = useEndorse(reel._id, reel.endorsements ?? 0);

  // Auto-play lifecycle: IntersectionObserver threshold 0.75
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        // play() trả về Promise -> .catch() để không văng lỗi
        // NotAllowedError / AbortError khi cuộn nhanh hoặc bị chặn autoplay
        videoRef.current?.play().catch(() => {});
      } else {
        videoRef.current?.pause(); // ra khỏi màn hình -> dừng ngay
      }
    }, { threshold: 0.75 });

    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Chuyển tab / thu nhỏ trình duyệt -> dừng media nền
  useEffect(() => {
    function handleVisibility() {
      if (document.hidden) videoRef.current?.pause();
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }

  return (
    <article
      ref={containerRef}
      className="reel-card"
      aria-label={`Handcam POV của ${reel.player} trên ${reel.map}`}
    >
      <video
        ref={videoRef}
        className="reel-card__video"
        src={reel.videoUrl}
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onError={() => setLoadError(true)}
        onLoadedData={() => setLoadError(false)}
      />

      {loadError && (
        <p className="reel-card__error" role="alert">
          Không tải được video. Kiểm tra lại <code>videoUrl</code> hoặc kết nối mạng.
        </p>
      )}

      {/* Lớp bấm play/pause: <button> thật để dùng được bằng bàn phím + screen reader */}
      <button
        type="button"
        className="reel-card__tap"
        onClick={togglePlay}
        aria-label={paused ? 'Phát video' : 'Tạm dừng video'}
      >
        {paused && (
          <span className="reel-card__play" aria-hidden="true">
            <PlayIcon />
          </span>
        )}
      </button>

      <span className="reel-card__badge">🎥 Handcam POV · {reel.map}</span>

      <button
        type="button"
        className="icon-btn reel-card__mute"
        onClick={toggleMute}
        aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}
        aria-pressed={!muted}
      >
        {muted ? <VolumeOffIcon /> : <VolumeOnIcon />}
      </button>

      <div className="reel-card__info">
        <h2 className="reel-card__author">
          {reel.handle} <span className="reel-card__player">{reel.player}</span>
        </h2>
        <p className="reel-card__caption">{reel.caption}</p>
        <Marquee text={`♪ ${reel.song}`} />
      </div>

      <ActionBar reel={reel} petition={petition} />
    </article>
  );
}
