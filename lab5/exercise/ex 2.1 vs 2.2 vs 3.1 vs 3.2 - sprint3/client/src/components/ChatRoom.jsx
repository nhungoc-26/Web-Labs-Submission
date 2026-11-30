import { useEffect, useState } from 'react';
import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import { getMessages } from '../lib/api.js';
import { auth } from '../lib/firebase.js';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom.js';
import { MessageList } from './MessageList.jsx';
import { Composer } from './Composer.jsx';
import styles from './Chat.module.css';

// Thêm tin vào danh sách, loại trùng theo _id (tin mình vừa POST
// sẽ về thêm 1 lần nữa qua Change Stream -> Pusher).
function mergeMessage(list, msg) {
  if (list.some((m) => m._id === msg._id)) return list;
  return [...list, msg].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

const CONNECTION_LABEL = {
  initialized: 'Đang khởi tạo',
  connecting: 'Đang kết nối',
  connected: 'Realtime: 1 WebSocket',
  unavailable: 'Mất kết nối',
  failed: 'Không hỗ trợ',
  disconnected: 'Đã ngắt',
};

export function ChatRoom({ room }) {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('loading');

  // Lịch sử tin nhắn (REST, có huỷ khi đổi phòng/unmount)
  useEffect(() => {
    const controller = new AbortController();
    getMessages(room.id, controller.signal)
      .then((docs) => {
        setMessages((prev) => docs.reduce(mergeMessage, prev));
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setStatus('error');
      });
    return () => controller.abort();
  }, [room.id]);

  // Realtime: 1 WebSocket cho mỗi phòng, deps chỉ có roomId
  const connection = useRealtimeRoom(room.id, (msg) => {
    setMessages((prev) => mergeMessage(prev, msg));
  });

  const badgeClass =
    connection === 'connected' ? styles.badgeOk
      : connection === 'connecting' || connection === 'initialized' ? styles.badgeWait
        : styles.badgeBad;

  return (
    <section className={styles.room} aria-labelledby="room-title">
      <header className={styles.header}>
        <div>
          <h2 id="room-title" className={styles.name}>{room.name}</h2>
          <p className={styles.topic}>{room.topic}</p>
        </div>
        <span className={`${styles.badge} ${badgeClass}`}>
          {connection === 'connected' ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}
          {CONNECTION_LABEL[connection] ?? connection}
        </span>
      </header>

      {status === 'loading' && (
        <p className={styles.empty} role="status">
          <Loader2 className="mx-auto mb-2 animate-spin" size={20} aria-hidden="true" />
          Đang tải lịch sử…
        </p>
      )}
      {status === 'error' && (
        <p className={styles.empty} role="alert">
          Không tải được lịch sử tin nhắn. Kiểm tra server (Ex 2.2) đã chạy chưa.
        </p>
      )}
      {status === 'ready' && <MessageList messages={messages} currentUid={auth?.currentUser?.uid} />}

      <Composer
        roomId={room.id}
        roomName={room.name}
        onSent={(doc) => setMessages((prev) => mergeMessage(prev, doc))}
      />
    </section>
  );
}
