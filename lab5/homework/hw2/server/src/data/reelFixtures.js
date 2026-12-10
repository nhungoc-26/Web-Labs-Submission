/**
 * Demo evidence clips. Footage under client/public/clips is SYNTHETIC 60fps
 * placeholder video (scripts/make-clips.sh) — replace videoUrl with real
 * handcam POV files you have the rights to. Telemetry is generated
 * deterministically (seeded PRNG) and flagged synthetic.
 */
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function makeTelemetry(seed, durationSec, base) {
  const rnd = mulberry32(seed);
  const samples = Array.from({ length: durationSec }, (_, t) => ({
    t,
    fps: round(base.fps + (rnd() - 0.5) * 0.6),
    verticalRecoilDeg: round(base.recoil + (rnd() - 0.5) * 0.5),
    syncOffsetMs: Math.round(base.sync + (rnd() - 0.5) * 12)
  }));
  const avg = k => round(samples.reduce((s, x) => s + x[k], 0) / samples.length);
  return {
    fps: avg('fps'),
    verticalRecoilDeg: avg('verticalRecoilDeg'),
    syncOffsetMs: Math.round(avg('syncOffsetMs')),
    samples,
    synthetic: true
  };
}

const DEF = [
  ['himass-pnc-01', 'Himass', 'PNC 2025', 'Himass · PNC 2025 · spray transfer POV', '2025-11-29T12:10:00Z', { fps: 59.94, recoil: 1.1, sync: 18 }],
  ['himass-d1-01', 'Himass', 'Asia Stars 2026 · Day 1', 'Himass · Asia Stars D1 · rotation call', '2026-09-17T11:05:00Z', { fps: 59.9, recoil: 1.25, sync: 22 }],
  ['himass-d1-02', 'Himass', 'Asia Stars 2026 · Day 1', 'Himass · Asia Stars D1 · final circle handcam', '2026-09-17T12:40:00Z', { fps: 60.0, recoil: 1.05, sync: 15 }],
  ['tanvuu-pnc-01', 'TanVuu', 'PNC 2025', 'TanVuu · PNC 2025 · compound hold POV', '2025-11-29T13:20:00Z', { fps: 59.97, recoil: 1.3, sync: 20 }],
  ['tanvuu-d1-01', 'TanVuu', 'Asia Stars 2026 · Day 1', 'TanVuu · Asia Stars D1 · vehicle peek', '2026-09-17T11:30:00Z', { fps: 59.88, recoil: 1.4, sync: 27 }],
  ['tanvuu-d1-02', 'TanVuu', 'Asia Stars 2026 · Day 1', 'TanVuu · Asia Stars D1 · zone edge fight', '2026-09-17T13:05:00Z', { fps: 59.95, recoil: 1.15, sync: 19 }]
];

export const REEL_FIXTURES = DEF.map(([slug, player, stage, title, recordedAt, base], i) => ({
  title,
  player,
  stage,
  videoUrl: `/clips/${slug}.mp4`,
  posterUrl: `/clips/${slug}.jpg`,
  durationSec: 6,
  recordedAt: new Date(recordedAt),
  telemetry: makeTelemetry(1000 + i * 77, 6, base),
  demo: true,
  endorsements: 0
}));

export const CLIP_SLUGS = DEF.map(d => d[0]);
