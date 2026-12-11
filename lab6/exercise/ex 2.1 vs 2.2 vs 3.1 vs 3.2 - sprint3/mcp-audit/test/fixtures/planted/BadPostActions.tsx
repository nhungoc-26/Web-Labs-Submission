// ⚠️ DELIBERATELY PLANTED DEFECTS for Sprint 3 – audit_wcag_buttons must flag every one.
export function BadPostActions({ onLike }: { onLike: () => void }) {
  return (
    <center>
      <div className="post__option" onClick={onLike}>Like</div>
      <span role="button" onClick={onLike}>Share</span>
      <button onClick={onLike}>
        <svg aria-hidden="true" />
      </button>
      <input placeholder="Search" />
    </center>
  );
}

export function GoodPostActions({ onLike }: { onLike: () => void }) {
  return (
    <>
      <button type="button" aria-pressed={false} onClick={onLike}>Like</button>
      <button type="button" aria-label="Share">
        <svg aria-hidden="true" />
      </button>
      <label htmlFor="q">Search</label>
      <input id="q" />
      <label>
        Inline <input />
      </label>
    </>
  );
}
