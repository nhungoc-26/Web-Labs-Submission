import { useEffect, useRef, useState } from 'react';
import Pusher from 'pusher-js';

// ============================================================
// KILLING THE SLIDE 16 WEBSOCKET LEAK
// ❌ Bản cũ:
//    useEffect(() => {
//      const pusher = new Pusher('a1b2c3hardcoded', { cluster: 'ap1' });
//      pusher.subscribe('messages').bind('inserted', (m) => setMessages([...messages, m]));
//    });          // không deps -> MỖI LẦN RENDER (mỗi tin mới) mở thêm 1 WebSocket
//                 // không cleanup -> socket cũ không bao giờ đóng
// ✅ Bản mới:
//    - deps chặt chẽ: chỉ [roomId] -> gửi 10 tin vẫn chỉ 1 WebSocket
//    - cleanup: unbind_all + unsubscribe + disconnect
//    - key lấy từ import.meta.env, không hard-code
// ============================================================

export function useRealtimeRoom(roomId, onMessage) {
  const [connection, setConnection] = useState('initialized');

  // "Latest ref": luôn gọi callback mới nhất mà KHÔNG đưa onMessage vào deps
  // (đưa vào thì mỗi render tạo hàm mới -> reconnect liên tục = leak).
  const onMessageRef = useRef(onMessage);
  useEffect(() => {
    onMessageRef.current = onMessage;
  });

  useEffect(() => {
    if (!roomId) return;
    if (!import.meta.env.VITE_PUSHER_KEY) {
      console.warn('Thiếu VITE_PUSHER_KEY trong client/.env, realtime bị tắt.');
      setConnection('unavailable');
      return;
    }

    const client = new Pusher(import.meta.env.VITE_PUSHER_KEY, {
      cluster: import.meta.env.VITE_PUSHER_CLUSTER,
    });
    client.connection.bind('state_change', ({ current }) => setConnection(current));

    const channel = client.subscribe(`room-${roomId}`);
    channel.bind('chat-message', (data) => onMessageRef.current?.(data));

    return () => {
      channel.unbind_all();
      client.unsubscribe(`room-${roomId}`);
      client.connection.unbind_all();
      client.disconnect();
    };
  }, [roomId]); // Strict dependency: roomId only

  return connection;
}
