import { useEffect, useRef } from 'react';
import { Bot } from 'lucide-react';
import styles from './Chat.module.css';

const timeFmt = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });
const ROLE_LABEL = { supporter: 'Supporter', player: 'Tuyển thủ', moderator: 'Moderator' };

// ============================================================
// WCAG 2.2 – 4.1.3 Status Messages
// role="log" + aria-live="polite": trình đọc màn hình đọc tin MỚI
// khi người dùng rảnh, không cắt ngang. aria-relevant="additions":
// chỉ đọc tin được thêm vào, không đọc lại cả danh sách.
// ============================================================
export function MessageList({ messages, currentUid }) {
  const endRef = useRef(null);

  // Cuộn tới tin mới nhất (đồng bộ với DOM -> effect hợp lệ)
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  return (
    <div
      className={styles.log}
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="Tin nhắn"
      tabIndex={0}
    >
      {messages.length === 0 && <p className={styles.empty}>Chưa có tin nhắn. Hãy mở đầu cuộc trò chuyện.</p>}

      {messages.map((m) => {
        const mine = m.senderUid === currentUid;
        const fromAgent = m.origin === 'agent';
        return (
          // key = _id từ MongoDB (do Change Stream phát kèm) -> ổn định
          <article
            key={m._id}
            className={`${styles.message} ${mine ? styles.mine : ''} ${fromAgent ? styles.fromAgent : ''}`}
            aria-label={`${m.senderName}${fromAgent ? ' qua AI agent' : ''}`}
          >
            <p className={styles.meta}>
              <span className={styles.sender}>{mine ? 'Bạn' : m.senderName}</span>
              <span>{ROLE_LABEL[m.role] ?? m.role}</span>
              {fromAgent && (
                <span className={styles.agentTag}>
                  <Bot size={12} aria-hidden="true" /> Gửi qua AI agent · đã duyệt
                </span>
              )}
              <time dateTime={m.createdAt}>{timeFmt.format(new Date(m.createdAt))}</time>
            </p>
            {/* Render dạng TEXT, không dangerouslySetInnerHTML -> chặn XSS */}
            <p className={styles.text}>{m.text}</p>
          </article>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
