import { useEffect, useLayoutEffect, useRef } from 'react';

const timeFmt = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });

function MessageBubble({ msg, mine, onRetry }) {
  return (
    <li className={`bubble-row ${mine ? 'mine' : ''}`}>
      <article className="bubble" aria-label={`${mine ? 'Bạn' : msg.author.name}, ${timeFmt.format(new Date(msg.createdAt))}`}>
        {!mine && <p className="bubble-author">{msg.author.name}</p>}
        <p className="bubble-text">{msg.text}</p>
        <p className="bubble-meta">
          <time dateTime={msg.createdAt}>{timeFmt.format(new Date(msg.createdAt))}</time>
          {msg.pending && <span> · đang gửi…</span>}
        </p>
        {msg.failed && (
          <button type="button" className="btn btn-sm btn-retry" onClick={() => onRetry(msg)}>
            Gửi lại
          </button>
        )}
      </article>
    </li>
  );
}

export function MessageList({ messages, myUid, hasOlder, loadOlder, loadingOlder, onRetry, label }) {
  const scrollRef = useRef(null);
  const stickToBottom = useRef(true);
  const prevHeight = useRef(0);
  const prevFirstId = useRef(null);

  // Keep the view pinned to the newest message unless the user scrolled up;
  // when older messages are prepended, preserve the visual position.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const firstId = messages[0]?._id;
    if (prevFirstId.current && firstId !== prevFirstId.current && !stickToBottom.current) {
      el.scrollTop += el.scrollHeight - prevHeight.current;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
    prevHeight.current = el.scrollHeight;
    prevFirstId.current = firstId;
  }, [messages]);

  useEffect(() => {
    const el = scrollRef.current;
    const onScroll = () => {
      stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="messages-scroll" ref={scrollRef} tabIndex={0} aria-label={label}>
      {hasOlder && (
        <div className="older">
          <button type="button" className="btn btn-sm" onClick={loadOlder} disabled={loadingOlder} aria-busy={loadingOlder}>
            {loadingOlder ? 'Đang tải…' : 'Tải tin nhắn cũ hơn'}
          </button>
        </div>
      )}
      <div role="log" aria-live="polite" aria-relevant="additions">
        <ol className="messages">
          {messages.map(m => (
            <MessageBubble key={m.clientId || m._id} msg={m} mine={m.author.uid === myUid} onRetry={onRetry} />
          ))}
        </ol>
      </div>
    </div>
  );
}
