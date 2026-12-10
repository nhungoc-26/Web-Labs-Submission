/** Toggle-button filter groups. Uses native <button> + aria-pressed. */
function ToggleGroup({ label, options, value, onChange, counts }) {
  return (
    <div className="toggle-group" role="group" aria-label={label}>
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          className="toggle"
          aria-pressed={value === opt.value ? 'true' : 'false'}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
          <span className="count" aria-label={`${counts[opt.value] ?? 0} clip`}>
            {counts[opt.value] ?? 0}
          </span>
        </button>
      ))}
    </div>
  );
}

export function FilterBar({ players, stages, filters, setFilters, playerCounts, stageCounts }) {
  return (
    <nav className="filterbar" aria-label="Lọc bằng chứng">
      <ToggleGroup
        label="Tuyển thủ"
        options={[{ value: 'all', label: 'Tất cả' }, ...players.map(p => ({ value: p, label: p }))]}
        value={filters.player}
        onChange={player => setFilters(f => ({ ...f, player }))}
        counts={playerCounts}
      />
      <ToggleGroup
        label="Giai đoạn giải đấu"
        options={[{ value: 'all', label: 'Mọi stage' }, ...stages.map(s => ({ value: s, label: s }))]}
        value={filters.stage}
        onChange={stage => setFilters(f => ({ ...f, stage }))}
        counts={stageCounts}
      />
    </nav>
  );
}
