import { useRef, useState } from 'react';
import { sanitizeText, detectInjection } from '../shared/sanitize.js';
import { humanClient } from '../webmcp/tools.js';
import { ResultView } from './ResultView.jsx';

const HELP =
  'Thử: "telemetry Himass", "so sánh timeline TanVuu", hoặc "soạn kiến nghị cho Himass: <nội dung của bạn, ≥20 ký tự>".';

/**
 * Deterministic intent router (no LLM). Chat text is UNTRUSTED: it is
 * sanitised, screened for injection, and can only reach tools through their
 * schemas. Write intents always go through the consent dialog.
 */
export function routeIntent(raw, reels, alias) {
  const text = sanitizeText(raw, { maxLength: 1500 });
  if (!text) return { kind: 'noop' };
  if (detectInjection(text).length) return { kind: 'blocked' };

  const player = /tan\s?vuu/i.test(text) ? 'TanVuu' : /himass/i.test(text) ? 'Himass' : null;

  if (/(kiến nghị|kien nghi|appeal|soạn|draft)/i.test(text)) {
    if (!player) return { kind: 'ask', message: 'Bạn muốn soạn kiến nghị cho Himass hay TanVuu?' };
    const statement = text.split(/[:：]/).slice(1).join(':').trim();
    return {
      kind: 'tool',
      tool: 'draftCommunityAppeal',
      input: {
        player,
        reelIds: reels.filter(r => r.player === player).slice(0, 6).map(r => r._id),
        tone: /ngắn|concise/i.test(text) ? 'concise' : 'formal',
        language: /\b(english|tiếng anh|en)\b/i.test(text) ? 'en' : 'vi',
        authorAlias: alias,
        statement
      }
    };
  }
  if (/(timeline|dòng thời gian|so sánh|mốc thời gian|án phạt|lệnh cấm|ban log)/i.test(text)) {
    if (!player) return { kind: 'ask', message: 'So sánh timeline cho Himass hay TanVuu?' };
    return { kind: 'tool', tool: 'compareBanTimeline', input: { player } };
  }
  if (/(telemetry|recoil|giật|fps|desync|lệch|sync)/i.test(text)) {
    if (!player) return { kind: 'ask', message: 'Xem telemetry của Himass hay TanVuu?' };
    return { kind: 'tool', tool: 'queryEvidenceTelemetry', input: { player } };
  }
  return { kind: 'ask', message: HELP };
}

export function ChatCopilot({ tools, reels }) {
  const [messages, setMessages] = useState([{ id: 0, role: 'bot', text: `Xin chào! ${HELP}` }]);
  const [draft, setDraft] = useState('');
  const [alias, setAlias] = useState('fan_vn');
  const [busy, setBusy] = useState(false);
  const idRef = useRef(1);
  const listRef = useRef(null);

  const push = msg => {
    setMessages(m => [...m, { id: idRef.current++, ...msg }]);
    queueMicrotask(() => listRef.current?.lastElementChild?.scrollIntoView({ block: 'end' }));
  };

  async function runTool(name, input) {
    const tool = tools.find(t => t.name === name);
    setBusy(true);
    try {
      const result = await tool.execute(input, humanClient);
      push({ role: 'tool', tool: name, result });
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    const shown = sanitizeText(draft, { maxLength: 1500 });
    push({ role: 'user', text: shown });
    setDraft('');
    const intent = routeIntent(draft, reels, alias);
    if (intent.kind === 'blocked') {
      push({
        role: 'bot',
        text: '⚠ Tin nhắn chứa nội dung giống câu lệnh điều khiển hệ thống. Đã chặn — không công cụ nào được gọi.'
      });
    } else if (intent.kind === 'ask') {
      push({ role: 'bot', text: intent.message });
    } else if (intent.kind === 'tool') {
      push({ role: 'bot', text: `Đang gọi ${intent.tool}…` });
      await runTool(intent.tool, intent.input);
    }
  }

  return (
    <section className="panel chat" aria-labelledby="chat-title">
      <h2 id="chat-title">Chat Copilot</h2>
      <ol className="messages" ref={listRef} aria-live="polite" aria-relevant="additions">
        {messages.map(m => (
          <li key={m.id} className={`msg msg-${m.role}`}>
            <span className="sr-only">{m.role === 'user' ? 'Bạn: ' : 'Copilot: '}</span>
            {m.role === 'tool' ? <ResultView tool={m.tool} result={m.result} /> : <p>{m.text}</p>}
          </li>
        ))}
      </ol>
      <form className="composer" onSubmit={onSubmit}>
        <label className="alias">
          Bút danh
          <input value={alias} maxLength={40} onChange={e => setAlias(e.target.value)} />
        </label>
        <label htmlFor="chat-input" className="sr-only">
          Tin nhắn
        </label>
        <textarea
          id="chat-input"
          rows={2}
          maxLength={1500}
          value={draft}
          placeholder="Hỏi về telemetry, timeline, hoặc soạn kiến nghị…"
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form.requestSubmit();
            }
          }}
        />
        <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy}>
          Gửi
        </button>
      </form>
    </section>
  );
}
