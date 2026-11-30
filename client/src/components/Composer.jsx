import { useState } from 'react';
import { Send, Loader2, FlaskConical } from 'lucide-react';
import { postMessageToApi } from '../lib/api.js';
import styles from './Chat.module.css';

const MAX_LEN = 1000;

export function Composer({ roomId, roomName, onSent }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [burst, setBurst] = useState(null); // tiến độ gửi 10 tin thử

  async function send(value) {
    const doc = await postMessageToApi(roomId, value);
    onSent(doc);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError('');
    try {
      await send(value);
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e) {
    // Enter gửi, Shift+Enter xuống dòng
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      handleSubmit(e);
    }
  }

  // Sprint 3 – Protocol verification: gửi 10 tin liên tiếp,
  // DevTools → Network → WS phải vẫn chỉ có 1 kết nối đang mở.
  async function handleBurst() {
    setError('');
    for (let i = 1; i <= 10; i++) {
      setBurst(i);
      try {
        await send(`Tin thử WebSocket #${i}/10`);
      } catch (err) {
        setError(err.message);
        break;
      }
    }
    setBurst(null);
  }

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <div className={styles.row}>
        <label htmlFor="composer-input" className={styles.label}>
          Tin nhắn gửi tới {roomName}
        </label>
        <textarea
          id="composer-input"
          className={styles.input}
          rows={1}
          value={text}
          maxLength={MAX_LEN}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Nhắn tới ${roomName}…`}
          aria-describedby="composer-hint"
        />
        <button type="submit" className={styles.send} disabled={!text.trim() || sending}>
          {sending ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
          <span className="sr-only md:not-sr-only">Gửi</span>
        </button>
      </div>

      <div className={styles.footer}>
        <span id="composer-hint">Enter để gửi · Shift+Enter xuống dòng · {text.length}/{MAX_LEN}</span>
        <button type="button" className={styles.ghost} onClick={handleBurst} disabled={burst !== null}>
          <FlaskConical size={14} aria-hidden="true" />
          {burst ? `Đang gửi ${burst}/10…` : 'Gửi 10 tin thử (kiểm tra WS)'}
        </button>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
