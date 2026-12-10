import { useCallback, useEffect, useState } from 'react';
import { chatApi } from '../lib/api.js';
import { usePusherChannel } from '../realtime/usePusherChannel.js';

const newClientId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 24);

/** Insert or replace by _id, or reconcile an optimistic message by clientId; keep chronological order. */
function upsert(list, msg) {
  const i = list.findIndex(m => m._id === msg._id || (msg.clientId && m.clientId === msg.clientId));
  const next = i === -1 ? [...list, msg] : list.map((m, k) => (k === i ? { ...msg, pending: false, failed: false } : m));
  return next.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
}

/**
 * Messages for ONE room. The parent renders <RoomView key={slug}>, so switching
 * rooms remounts and resets this state without any reset effect.
 */
export function useRoomMessages(room, user) {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState('loading');
  const [cursor, setCursor] = useState(null);
  const [loadingOlder, setLoadingOlder] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    chatApi
      .messages(room.slug, { limit: 30 }, controller.signal)
      .then(res => {
        setMessages(prev => res.data.reduce(upsert, prev));
        setCursor(res.hasMore ? res.nextCursor : null);
        setStatus('ready');
      })
      .catch(err => err.name !== 'AbortError' && setStatus('error'));
    return () => controller.abort();
  }, [room.slug]);

  // Realtime inserts (published by the server's scoped change stream).
  usePusherChannel(room.channel, 'message:new', msg => setMessages(list => upsert(list, msg)));

  const loadOlder = useCallback(async () => {
    if (!cursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await chatApi.messages(room.slug, { before: cursor, limit: 30 });
      setMessages(list => res.data.reduce(upsert, list));
      setCursor(res.hasMore ? res.nextCursor : null);
    } finally {
      setLoadingOlder(false);
    }
  }, [cursor, loadingOlder, room.slug]);

  const send = useCallback(
    async (text, existingClientId) => {
      const clientId = existingClientId ?? newClientId();
      if (!existingClientId) {
        setMessages(list =>
          upsert(list, {
            _id: `tmp-${clientId}`,
            clientId,
            room: room.slug,
            text,
            author: { uid: user.uid, name: user.displayName || 'Bạn', photoURL: user.photoURL },
            createdAt: new Date().toISOString(),
            pending: true
          })
        );
      } else {
        setMessages(list => list.map(m => (m.clientId === clientId ? { ...m, pending: true, failed: false } : m)));
      }
      try {
        const saved = await chatApi.send(room.slug, text, clientId);
        setMessages(list => upsert(list, saved));
      } catch {
        setMessages(list => list.map(m => (m.clientId === clientId ? { ...m, pending: false, failed: true } : m)));
      }
    },
    [room.slug, user]
  );

  return { messages, status, hasOlder: Boolean(cursor), loadOlder, loadingOlder, send };
}
