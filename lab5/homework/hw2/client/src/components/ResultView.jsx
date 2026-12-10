/** Renders tool results as structured UI (never as HTML from the payload). */
export function ResultView({ tool, result }) {
  if (result.isError) {
    let err = {};
    try {
      err = JSON.parse(result.content[0].text);
    } catch {
      /* ignore */
    }
    return (
      <div className="result result-error" role="alert">
        <strong>{err.error || 'ERROR'}</strong>: {err.message}
        {err.issues?.length > 0 && (
          <ul>
            {err.issues.map((i, k) => (
              <li key={k}>
                <code>{i.path || '(root)'}</code> — {i.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  const d = result.structuredContent;

  if (tool === 'queryEvidenceTelemetry') {
    return (
      <div className="result">
        <table>
          <caption>
            Telemetry · {d.clips.length} clip · {d.sampleCount} mẫu {d.synthetic && <em>(synthetic)</em>}
          </caption>
          <thead>
            <tr>
              <th scope="col">Chỉ số</th>
              <th scope="col">TB</th>
              <th scope="col">SD</th>
              <th scope="col">Min–Max</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['fps', d.fps],
              ['verticalRecoilDeg', d.verticalRecoilDeg],
              ['syncOffsetMs', d.syncOffsetMs]
            ].map(([k, s]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>{s.mean}</td>
                <td>{s.sd}</td>
                <td>
                  {s.min}–{s.max}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Độ ổn định fps (±1 quanh 60): <strong>{d.fps.stabilityPct}%</strong>
        </p>
        <p className="muted">{d.caveat}</p>
      </div>
    );
  }

  if (tool === 'compareBanTimeline') {
    return (
      <div className="result">
        <table>
          <caption>So sánh clip với mốc chính thức (theo ngày)</caption>
          <thead>
            <tr>
              <th scope="col">Clip</th>
              <th scope="col">Ngày (VN)</th>
              <th scope="col">Trước công bố án</th>
              <th scope="col">Trong ngày bị tố</th>
            </tr>
          </thead>
          <tbody>
            {d.clips.map(c => (
              <tr key={c.reelId}>
                <th scope="row">{c.title}</th>
                <td>{c.clipDateVn}</td>
                <td>{c.daysBeforeBanAnnouncement} ngày</td>
                <td>{c.duringAllegedEvent ? 'Có' : 'Không'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <details>
          <summary>Mốc chính thức ({d.official.length})</summary>
          <ul>
            {d.official.map(o => (
              <li key={o.date + o.label}>
                <time dateTime={o.date}>{o.date}</time> — {o.label}
              </li>
            ))}
          </ul>
        </details>
        <p className="muted">{d.caveat}</p>
      </div>
    );
  }

  return (
    <div className="result result-ok">
      Đã lưu bản nháp <code>{d.id}</code> (trạng thái: {d.status}).
    </div>
  );
}
