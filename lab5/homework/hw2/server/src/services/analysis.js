import { BAN_TIMELINE, SOURCES } from '../data/caseData.js';

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function stats(values) {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  return { mean: round(mean), sd: round(sd, 3), min: round(Math.min(...values)), max: round(Math.max(...values)) };
}

/**
 * fps stability, vertical recoil and desync metrics for one or more reels.
 * fpsStability = share of samples within ±1 fps of 60.
 */
export function telemetryReport(reels) {
  const samples = reels.flatMap(r => r.telemetry.samples);
  if (!samples.length) return null;
  const fps = samples.map(s => s.fps);
  return {
    clips: reels.map(r => ({ reelId: String(r._id), title: r.title, stage: r.stage })),
    sampleCount: samples.length,
    fps: { ...stats(fps), stabilityPct: round((fps.filter(f => Math.abs(f - 60) <= 1).length / fps.length) * 100, 1) },
    verticalRecoilDeg: stats(samples.map(s => s.verticalRecoilDeg)),
    syncOffsetMs: stats(samples.map(s => s.syncOffsetMs)),
    synthetic: reels.every(r => r.telemetry.synthetic),
    caveat:
      'Synthetic demo telemetry. KRAFTON’s published finding concerned stream sniping / outside information, which recoil or fps metrics cannot confirm or refute.'
  };
}

const DAY_MS = 86_400_000;

/**
 * Places each clip on the official timeline. Official dates are announcement
 * DATES (no server ban-log timestamps were published), so comparisons are at
 * day granularity in Asia/Ho_Chi_Minh.
 */
export function compareWithTimeline(reels) {
  const toVnDate = d => new Date(new Date(d).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
  const ban = BAN_TIMELINE.find(e => e.kind === 'ban');
  const allegation = BAN_TIMELINE.find(e => e.id === 'evt-open');

  return {
    official: BAN_TIMELINE.map(e => ({
      date: e.date,
      label: e.label,
      sources: e.sources.map(k => SOURCES[k].url)
    })),
    clips: reels.map(r => {
      const clipDate = toVnDate(r.recordedAt);
      const daysBeforeBan = Math.round((Date.parse(ban.date) - Date.parse(clipDate)) / DAY_MS);
      return {
        reelId: String(r._id),
        title: r.title,
        clipStartUtc: new Date(r.recordedAt).toISOString(),
        clipDateVn: clipDate,
        durationSec: r.durationSec,
        daysBeforeBanAnnouncement: daysBeforeBan,
        duringAllegedEvent: clipDate === allegation.date,
        demoFootage: Boolean(r.demo)
      };
    }),
    granularity: 'day',
    caveat:
      'No official server ban-log timestamps were published; official entries are announcement dates from news reporting. Clip timestamps are demo values.'
  };
}
