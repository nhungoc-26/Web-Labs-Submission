import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

/** Grounded case file: timeline + sources, served by GET /api/v2/case. */
export function CasePanel() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .getCase(controller.signal)
      .then(setData)
      .catch(e => e.name !== 'AbortError' && setFailed(true));
    return () => controller.abort();
  }, []);

  if (failed) return <p role="alert">Không tải được hồ sơ vụ việc.</p>;
  if (!data) return <p aria-busy="true">Đang tải hồ sơ…</p>;

  return (
    <section className="case" aria-labelledby="case-title">
      <h2 id="case-title">Hồ sơ vụ việc · {data.tournament.name}</h2>
      <p className="muted">{data.disclaimer}</p>
      <ul className="players">
        {data.players.map(p => (
          <li key={p.tag}>
            <strong>{p.tag}</strong> — {p.realName} ({p.team})
          </li>
        ))}
      </ul>
      <ol className="timeline">
        {data.timeline.map(evt => (
          <li key={evt.id} className={`evt evt-${evt.kind}`}>
            <time dateTime={evt.date}>{evt.date}</time>
            <h3>{evt.label}</h3>
            <p>{evt.detail}</p>
            {evt.note && <p className="note">⚠ {evt.note}</p>}
            <p className="sources">
              Nguồn:{' '}
              {evt.sources.map((s, i) => (
                <span key={s.key}>
                  {i > 0 && ', '}
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.outlet}
                  </a>
                </span>
              ))}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
