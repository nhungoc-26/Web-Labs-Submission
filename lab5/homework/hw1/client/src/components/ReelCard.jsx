import { useEffect, useRef, useState } from 'react';
import { TelemetryHUD } from './TelemetryHUD.jsx';

const VISIBLE_RATIO = 0.6;

export function ReelCard({ reel, index, total, onEndorse, pending }) {
  const articleRef = useRef(null);
  const videoRef = useRef(null);
  const [needsTap, setNeedsTap] = useState(false);
  const [playbackFps, setPlaybackFps] = useState(null);

  // IntersectionObserver-driven playback: play when ≥60% visible, pause otherwise.
  useEffect(() => {
    const el = articleRef.current;
    const video = videoRef.current;
    if (!el || !video) return;

    const tryPlay = () => {
      // play() returns a promise that rejects under autoplay policies — always guard it.
      video
        .play()
        .then(() => setNeedsTap(false))
        .catch(() => setNeedsTap(true));
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= VISIBLE_RATIO && !document.hidden) tryPlay();
        else video.pause();
      },
      { threshold: [0, VISIBLE_RATIO, 1] }
    );
    io.observe(el);

    const onVisibility = () => document.hidden && video.pause();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      video.pause();
    };
  }, []);

  // Measure real presented frame rate with requestVideoFrameCallback (Chromium/Safari).
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !('requestVideoFrameCallback' in HTMLVideoElement.prototype)) return;
    let handle;
    let last = null;
    const tick = (_now, meta) => {
      if (last && meta.mediaTime > last.mediaTime) {
        const dt = meta.mediaTime - last.mediaTime;
        if (dt >= 1) {
          setPlaybackFps(Math.round((meta.presentedFrames - last.presentedFrames) / dt));
          last = meta;
        }
      } else {
        last = meta;
      }
      handle = video.requestVideoFrameCallback(tick);
    };
    handle = video.requestVideoFrameCallback(tick);
    return () => video.cancelVideoFrameCallback(handle);
  }, []);

  const recorded = new Date(reel.recordedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const titleId = `reel-title-${reel._id}`;

  return (
    <article
      ref={articleRef}
      className="reel"
      aria-labelledby={titleId}
      aria-roledescription="evidence clip"
      aria-posinset={index + 1}
      aria-setsize={total}
    >
      <video
        ref={videoRef}
        className="reel-video"
        src={reel.videoUrl}
        poster={reel.posterUrl}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={`${reel.title} — handcam POV clip`}
      />

      {needsTap && (
        <button
          type="button"
          className="tap-to-play"
          onClick={() => videoRef.current?.play().then(() => setNeedsTap(false)).catch(() => {})}
        >
          ▶ Phát clip
        </button>
      )}

      <TelemetryHUD telemetry={reel.telemetry} playbackFps={playbackFps} />

      <div className="reel-meta">
        <p className="chips">
          <span className="chip">{reel.player}</span>
          <span className="chip chip-muted">{reel.stage}</span>
          {reel.demo && <span className="chip chip-warn">Demo footage</span>}
        </p>
        <h2 id={titleId}>{reel.title}</h2>
        <p className="muted">
          <time dateTime={reel.recordedAt}>{recorded}</time> · {index + 1}/{total}
        </p>
      </div>

      <div className="reel-actions">
        <button
          type="button"
          className="endorse"
          aria-pressed={reel.endorsedByMe ? 'true' : 'false'}
          aria-busy={pending ? 'true' : 'false'}
          disabled={pending}
          onClick={() => onEndorse(reel)}
        >
          <span aria-hidden="true">{reel.endorsedByMe ? '✊' : '🤝'}</span>
          <span className="endorse-count">{reel.endorsements.toLocaleString('vi-VN')}</span>
          <span className="sr-only">
            {reel.endorsedByMe ? 'Đã ký kiến nghị cho clip này' : 'Ký kiến nghị cho clip này'}
          </span>
        </button>
      </div>
    </article>
  );
}
