import { useMemo, useRef, useState } from 'react';
import { useReels } from './hooks/useReels.js';
import { api, ApiError } from './lib/api.js';
import { FilterBar } from './components/FilterBar.jsx';
import { ReelCard } from './components/ReelCard.jsx';
import { CasePanel } from './components/CasePanel.jsx';

const PLAYERS = ['Himass', 'TanVuu'];
const STAGES = ['PNC 2025', 'Asia Stars 2026 · Day 1'];

export default function App() {
  const { reels, status, error, reload, patchReel } = useReels();
  const [filters, setFilters] = useState({ player: 'all', stage: 'all' });
  const [pendingId, setPendingId] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const dialogRef = useRef(null);

  // ── Zero-effect derived filtering: computed during render, never synced via useEffect.
  const visible = useMemo(
    () =>
      reels.filter(
        r =>
          (filters.player === 'all' || r.player === filters.player) &&
          (filters.stage === 'all' || r.stage === filters.stage)
      ),
    [reels, filters]
  );
  const playerCounts = useMemo(() => {
    const base = reels.filter(r => filters.stage === 'all' || r.stage === filters.stage);
    return Object.fromEntries([['all', base.length], ...PLAYERS.map(p => [p, base.filter(r => r.player === p).length])]);
  }, [reels, filters.stage]);
  const stageCounts = useMemo(() => {
    const base = reels.filter(r => filters.player === 'all' || r.player === filters.player);
    return Object.fromEntries([['all', base.length], ...STAGES.map(s => [s, base.filter(r => r.stage === s).length])]);
  }, [reels, filters.player]);
  const totalSignatures = useMemo(() => reels.reduce((s, r) => s + r.endorsements, 0), [reels]);

  async function handleEndorse(reel) {
    if (reel.endorsedByMe) {
      setAnnouncement('Bạn đã ký cho clip này rồi.');
      return;
    }
    setPendingId(reel._id);
    try {
      const res = await api.endorse(reel._id);
      patchReel(reel._id, { endorsements: res.endorsements, endorsedByMe: true });
      setAnnouncement(`Đã ký. Clip hiện có ${res.endorsements} chữ ký.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Idempotent: server already has our signature — reconcile UI, no double count.
        patchReel(reel._id, {
          endorsedByMe: true,
          ...(typeof err.body?.endorsements === 'number' ? { endorsements: err.body.endorsements } : {})
        });
        setAnnouncement('Chữ ký của bạn đã được ghi nhận trước đó.');
      } else {
        setAnnouncement('Ký thất bại, vui lòng thử lại.');
      }
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
      <a className="skip-link" href="#feed">
        Bỏ qua tới nguồn clip
      </a>
      <header className="topbar">
        <div className="brand">
          <h1>#JusticeForHimassTanVuu</h1>
          <p className="muted">
            {totalSignatures.toLocaleString('vi-VN')} chữ ký · {visible.length} clip
          </p>
        </div>
        <button type="button" className="btn" onClick={() => dialogRef.current?.showModal()}>
          Hồ sơ vụ việc
        </button>
        <FilterBar
          players={PLAYERS}
          stages={STAGES}
          filters={filters}
          setFilters={setFilters}
          playerCounts={playerCounts}
          stageCounts={stageCounts}
        />
      </header>

      <main id="feed" className="feed" tabIndex={-1} aria-label="Nguồn clip bằng chứng" aria-busy={status === 'loading'}>
        {status === 'loading' && <p className="state">Đang tải clip…</p>}
        {status === 'error' && (
          <div className="state" role="alert">
            <p>Không tải được clip ({error?.message}).</p>
            <button type="button" className="btn" onClick={reload}>
              Thử lại
            </button>
          </div>
        )}
        {status === 'ready' && visible.length === 0 && (
          <p className="state">Không có clip nào khớp bộ lọc.</p>
        )}
        {visible.map((reel, i) => (
          <ReelCard
            key={reel._id}
            reel={reel}
            index={i}
            total={visible.length}
            onEndorse={handleEndorse}
            pending={pendingId === reel._id}
          />
        ))}
      </main>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <dialog ref={dialogRef} className="case-dialog" aria-label="Hồ sơ vụ việc">
        <form method="dialog">
          <button type="submit" className="btn close" aria-label="Đóng hồ sơ">
            ✕
          </button>
        </form>
        <CasePanel />
      </dialog>
    </>
  );
}
