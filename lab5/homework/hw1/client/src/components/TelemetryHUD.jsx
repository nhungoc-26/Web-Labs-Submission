/**
 * Recoil Telemetry HUD overlay. The ticker is a pure-CSS @keyframes marquee
 * (no JS timers); content is duplicated so the loop is seamless.
 */
export function TelemetryHUD({ telemetry, playbackFps }) {
  const { fps, verticalRecoilDeg, syncOffsetMs, synthetic } = telemetry;
  const items = [
    `FPS ${fps.toFixed(2)}`,
    `VERTICAL RECOIL ${verticalRecoilDeg.toFixed(2)}°`,
    `SYNC OFFSET ${syncOffsetMs} ms`,
    synthetic ? 'SYNTHETIC DEMO TELEMETRY' : 'CAPTURED TELEMETRY'
  ];
  const strip = items.join('   ◆   ');

  return (
    <div className="hud" role="group" aria-label="Recoil telemetry">
      <dl className="hud-stats">
        <div>
          <dt>fps</dt>
          <dd>{fps.toFixed(1)}</dd>
        </div>
        <div>
          <dt>verticalRecoilDeg</dt>
          <dd>{verticalRecoilDeg.toFixed(2)}°</dd>
        </div>
        <div>
          <dt>syncOffsetMs</dt>
          <dd>{syncOffsetMs}</dd>
        </div>
        <div>
          <dt>playback</dt>
          <dd aria-live="off">{playbackFps ? `${playbackFps} fps` : '—'}</dd>
        </div>
      </dl>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          <span>{strip}   ◆   </span>
          <span>{strip}   ◆   </span>
        </div>
      </div>
      {synthetic && <p className="sr-only">Telemetry values are synthetic demo data.</p>}
    </div>
  );
}
