/**
 * Grounded esports case data — PUBG Asia Stars 2026 / KRAFTON sanctions.
 *
 * Every event below is taken from published news reports (see `sources`).
 * Where outlets disagree, the discrepancy is recorded in `note` instead of
 * being silently "resolved". Nothing here is invented.
 *
 * IMPORTANT: KRAFTON's finding was about *stream sniping / use of outside
 * information*, NOT aim assistance. The recoil/fps/sync telemetry in seed.js
 * is SYNTHETIC demo data generated for the assignment and is labelled
 * `synthetic: true` everywhere it is served or displayed.
 */
export const SOURCES = {
  tuoitre_0924: {
    title: 'Vietnamese PUBG stars Himass, TanVuu handed lifetime bans as ruling sparks backlash',
    outlet: 'Tuoi Tre News',
    url: 'https://news.tuoitre.vn/vietnamese-pubg-stars-himass-tanvuu-handed-lifetime-bans-as-ruling-sparks-backlash-103260924100621514.htm',
    published: '2026-09-24T10:24:00+07:00'
  },
  ace_insiders: {
    title: 'Krafton Permanently Bans Himass and TanVuu for Stream Sniping at PUBG Asia Stars 2026',
    outlet: 'Ace Esports Insiders',
    url: 'https://www.aceesportsinsiders.in/post/krafton-permanently-bans-himass-and-tanvuu-for-stream-sniping-at-pubg-asia-stars-2026'
  },
  tuoitre_0926: {
    title: "Vietnamese PUBG star Himass breaks silence after Krafton's controversial lifetime ban",
    outlet: 'Tuoi Tre News',
    url: 'https://news.tuoitre.vn/vietnamese-pubg-star-himass-breaks-silence-after-kraftons-controversial-lifetime-ban-103260926091800352.htm'
  },
  tienphong_1006: {
    title: 'Sau "ồn ào" PUBG PC, tuyển thủ Himass - TanVuu tiếp tục bị "cấm" ở game mới?',
    outlet: 'Tiền Phong / Hoa Học Trò',
    url: 'https://tienphong.vn/sau-on-ao-pubg-pc-himass-tanvuu-tiep-tuc-bi-cam-o-game-moi-post1882605.tpo',
    published: '2026-10-06T13:30:00+07:00'
  }
};

export const PLAYERS = [
  { tag: 'Himass', realName: 'Lã Phương Tiến Đạt', team: "Anyone's Legend" },
  { tag: 'TanVuu', realName: 'Trần Tấn Vũ', team: 'GAM x The Expendables' }
];

export const TOURNAMENT = {
  name: 'PUBG Asia Stars 2026',
  format: 'Online exhibition (showmatch), 48 PUBG Partners & streamers from six Asian regions, 3 scheduled days',
  prizePoolUsd: 70000,
  organizer: 'KRAFTON',
  stages: ['Day 1', 'Day 2', 'Day 3']
};

/** Stages used to tag evidence clips (filterable in the reels feed). */
export const CLIP_STAGES = ['PNC 2025', 'Asia Stars 2026 · Day 1'];

/** Official / reported timeline. Dates are local (UTC+7 for VN outlets). */
export const BAN_TIMELINE = [
  {
    id: 'evt-open', date: '2026-09-17', kind: 'tournament',
    label: 'PUBG Asia Stars 2026 opens (Day 1)',
    detail: 'Stream-sniping allegations against Himass and TanVuu surface after Day 1 matches, raised by a Korean participant.',
    sources: ['ace_insiders', 'tuoitre_0924']
  },
  {
    id: 'evt-0919', date: '2026-09-19', kind: 'organizer',
    label: 'KRAFTON announces roster changes & delayed streams',
    detail: 'Roster changes, delayed broadcasts for major matches, reissued guidelines and stronger monitoring — players not named yet. The two players are later named, removed (replaced by Taikonn and Hoangf) and lose PUBG Vietnam Partner status.',
    sources: ['ace_insiders', 'tuoitre_0924']
  },
  {
    id: 'evt-0920', date: '2026-09-20', kind: 'organizer',
    label: 'Day 3 cancelled; KRAFTON admits rushed announcement',
    detail: 'Korean participants had boycotted Day 2. KRAFTON cancels Day 3 and admits information was released before verification was complete.',
    note: 'Outlets differ on which of these happened on Sep 20 — Ace Esports Insiders reports the Day 3 cancellation, Tuoi Tre reports the admission.',
    sources: ['ace_insiders', 'tuoitre_0924']
  },
  {
    id: 'evt-0921', date: '2026-09-21', kind: 'organizer',
    label: 'Second apology; head of PUBG Publishing confirms violations',
    detail: 'KRAFTON apologises again for the handling and says disciplinary proceedings will continue.',
    sources: ['tuoitre_0924', 'ace_insiders']
  },
  {
    id: 'evt-ban', date: '2026-09-23', kind: 'ban',
    label: 'Permanent sanctions announced',
    detail: 'Permanent PUBG: Battlegrounds account bans and lifetime exclusion from all KRAFTON-organised or sanctioned events (PGC, PGS, PNC). Stated reason: stream sniping / use of external information. The players may still submit explanations or appeal through PUBG Esports procedures.',
    sources: ['tuoitre_0924', 'ace_insiders']
  },
  {
    id: 'evt-response', date: '2026-09-26', kind: 'player',
    label: 'Himass speaks publicly after the ban',
    detail: 'Himass voices concern about the impact on other players who invested years in PUBG careers.',
    sources: ['tuoitre_0926']
  },
  {
    id: 'evt-1006', date: '2026-10-06', kind: 'player',
    label: 'Players move to other titles',
    detail: 'On a VTVcab broadcast both say they were not notified of a rule change for Asia Stars 2026; both report exploring other games.',
    sources: ['tienphong_1006']
  }
];

export function caseSummary() {
  return {
    title: '#JusticeForHimassTanVuu — case file',
    disclaimer:
      'Timeline from published reporting (sources listed). Telemetry values shown on clips are SYNTHETIC demo data for coursework, not forensic evidence.',
    tournament: TOURNAMENT,
    players: PLAYERS,
    timeline: BAN_TIMELINE.map(e => ({ ...e, sources: e.sources.map(k => ({ key: k, ...SOURCES[k] })) })),
    retrievedAt: '2026-12-09'
  };
}
