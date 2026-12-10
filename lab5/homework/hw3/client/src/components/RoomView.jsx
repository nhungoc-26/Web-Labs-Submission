import { useRoomMessages } from '../hooks/useRoomMessages.js';
import { MessageList } from './MessageList.jsx';
import { Composer } from './Composer.jsx';

export function RoomView({ room, user }) {
  const { messages, status, hasOlder, loadOlder, loadingOlder, send } = useRoomMessages(room, user);

  return (
    <section className="room" aria-labelledby="room-title">
      <header className="room-header">
        <h2 id="room-title">{room.name}</h2>
        <p className="muted">
          {room.tag} · {room.description}
        </p>
      </header>
      {status === 'loading' && <p className="state">Đang tải tin nhắn…</p>}
      {status === 'error' && (
        <p className="state" role="alert">
          Không tải được tin nhắn.
        </p>
      )}
      {status === 'ready' && messages.length === 0 && <p className="state">Chưa có tin nhắn. Hãy mở đầu!</p>}
      <MessageList
        label={`Tin nhắn trong ${room.name}`}
        messages={messages}
        myUid={user.uid}
        hasOlder={hasOlder}
        loadOlder={loadOlder}
        loadingOlder={loadingOlder}
        onRetry={m => send(m.text, m.clientId)}
      />
      <Composer roomName={room.name} onSend={text => send(text)} />
    </section>
  );
}
