import { useId, useState } from 'react';

const MAX = 1000;

export function Composer({ onSend, roomName }) {
  const [text, setText] = useState('');
  const id = useId();
  const trimmed = text.trim();

  function submit(e) {
    e.preventDefault();
    if (!trimmed || trimmed.length > MAX) return;
    onSend(trimmed);
    setText('');
  }

  return (
    <form className="composer" onSubmit={submit}>
      <label htmlFor={id} className="sr-only">
        Tin nhắn tới {roomName}
      </label>
      <textarea
        id={id}
        rows={1}
        value={text}
        maxLength={MAX}
        placeholder={`Nhắn tới ${roomName}…`}
        aria-describedby={`${id}-count`}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.currentTarget.form.requestSubmit();
          }
        }}
      />
      <span id={`${id}-count`} className="counter" aria-live="off">
        {text.length}/{MAX}
      </span>
      <button type="submit" className="btn btn-primary" disabled={!trimmed}>
        Gửi
      </button>
    </form>
  );
}
