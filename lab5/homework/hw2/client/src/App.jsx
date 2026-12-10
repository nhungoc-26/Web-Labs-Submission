import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './lib/api.js';
import { createTools, humanClient } from './webmcp/tools.js';
import { useWebMcpTools } from './webmcp/useWebMcpTools.js';
import { useConsentGate } from './components/ConsentDialog.jsx';
import { ChatCopilot } from './components/ChatCopilot.jsx';
import { ResultView } from './components/ResultView.jsx';

export default function App() {
  const { requestConsent, dialog } = useConsentGate();
  const [activity, setActivity] = useState([]);
  const [reels, setReels] = useState([]);
  const [panelResult, setPanelResult] = useState(null);

  const seq = useRef(0);
  const onActivity = useCallback(evt => setActivity(a => [{ ...evt, id: ++seq.current }, ...a].slice(0, 30)), []);
  // Stable tool objects → registered once per mount (StrictMode re-mount re-registers cleanly).
  const tools = useMemo(() => createTools({ requestConsent, onActivity }), [requestConsent, onActivity]);
  const webmcp = useWebMcpTools(tools);

  useEffect(() => {
    const c = new AbortController();
    api.listReels(c.signal).then(setReels).catch(() => {});
    return () => c.abort();
  }, []);

  async function runFromPanel(name, input) {
    const result = await tools.find(t => t.name === name).execute(input, humanClient);
    setPanelResult({ tool: name, result });
  }

  return (
    <>
      <header className="app-header">
        <div>
          <h1>Evidence &amp; Chat Copilot</h1>
          <p className="muted">#JusticeForHimassTanVuu · giao diện kép: người dùng + AI agent (WebMCP)</p>
        </div>
        <p className={`badge badge-${webmcp.status}`} role="status">
          {webmcp.status === 'registered' && `WebMCP: ${webmcp.names.length} tool đã đăng ký`}
          {webmcp.status === 'unsupported' && 'WebMCP không khả dụng — dùng giao diện người dùng'}
          {webmcp.status === 'error' && `WebMCP lỗi: ${webmcp.error}`}
          {webmcp.status === 'pending' && 'Đang kiểm tra WebMCP…'}
        </p>
      </header>

      <main className="layout">
        <section className="panel" aria-labelledby="ev-title">
          <h2 id="ev-title">Kho bằng chứng</h2>
          <p className="muted small">Clip & telemetry là dữ liệu demo tổng hợp.</p>
          <ul className="clips">
            {reels.map(r => (
              <li key={r._id}>
                <span className="clip-title">{r.title}</span>
                <span className="muted small">
                  {r.telemetry.fps} fps · {r.telemetry.verticalRecoilDeg}° · {r.telemetry.syncOffsetMs} ms
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => runFromPanel('queryEvidenceTelemetry', { reelId: r._id })}
                  aria-label={`Xem telemetry: ${r.title}`}
                >
                  Telemetry
                </button>
              </li>
            ))}
          </ul>
          <div className="row">
            {['Himass', 'TanVuu'].map(p => (
              <button key={p} type="button" className="btn" onClick={() => runFromPanel('compareBanTimeline', { player: p })}>
                Timeline {p}
              </button>
            ))}
          </div>
          {panelResult && <ResultView tool={panelResult.tool} result={panelResult.result} />}
        </section>

        <ChatCopilot tools={tools} reels={reels} />

        <section className="panel" aria-labelledby="act-title">
          <h2 id="act-title">Nhật ký tool</h2>
          <ul className="activity" aria-live="polite">
            {activity.length === 0 && <li className="muted">Chưa có lệnh gọi nào.</li>}
            {activity.map(a => (
              <li key={a.id}>
                <time dateTime={new Date(a.at).toISOString()}>{new Date(a.at).toLocaleTimeString('vi-VN')}</time>{' '}
                <code>{a.tool}</code> <span className={`phase phase-${a.phase}`}>{a.phase}</span>
              </li>
            ))}
          </ul>
          <details>
            <summary>Định nghĩa tool (JSON Schema)</summary>
            <pre className="schema">
              {JSON.stringify(
                tools.map(t => ({ name: t.name, annotations: t.annotations, inputSchema: t.inputSchema })),
                null,
                2
              )}
            </pre>
          </details>
        </section>
      </main>
      {dialog}
    </>
  );
}
