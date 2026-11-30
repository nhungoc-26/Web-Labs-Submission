import clips from '../data/clips.json';

export const PLAYERS = ['Himass', 'TanVuu'];

// Hàm THUẦN: truy vấn clip bằng chứng (FPS telemetry + handcam) theo người chơi.
// Dùng chung cho UI và cho WebMCP tool searchEvidenceClips.
export function queryClips(player, { type, limit = 20 } = {}) {
  const result = clips
    .filter((c) => !player || c.player === player)
    .filter((c) => !type || c.type === type)
    .slice(0, limit)
    .map(({ _id, title, player: p, map, type: t, duration, avgFps, recordedAt }) => ({
      id: _id,
      title,
      player: p,
      map,
      type: t,
      durationSec: duration,
      avgFps,
      recordedAt,
    }));

  return { player: player || 'all', count: result.length, clips: result };
}
