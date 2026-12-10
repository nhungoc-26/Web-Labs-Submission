import { useEffect, useRef, useState } from 'react';
import { chatApi } from '../lib/api.js';
import { useAuth } from '../auth/AuthProvider.jsx';
import { useConnectionState } from '../realtime/usePusherChannel.js';
import { RoomView } from './RoomView.jsx';

const STATE_LABEL = {
  connected: 'Đã kết nối',
  connecting: 'Đang kết nối…',
  initialized: 'Đang khởi tạo…',
  unavailable: 'Mất kết nối',
  failed: 'Không hỗ trợ',
  disconnected: 'Ngắt kết nối'
};

/**
 * Layout: the outer element is a size container. Below 600px of container
 * width the room list is an off-canvas drawer toggled by a button with
 * aria-expanded; at ≥600px (@container shell (min-width: 600px)) it becomes a
 * permanent sidebar and the toggle is hidden.
 */
export function ChatShell() {
  const { user, signOut } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [activeSlug, setActiveSlug] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const toggleRef = useRef(null);
  const drawerRef = useRef(null);
  const conn = useConnectionState(true);

  useEffect(() => {
    const c = new AbortController();
    chatApi
      .rooms(c.signal)
      .then(list => {
        setRooms(list);
        setActiveSlug(s => s ?? list[0]?.slug ?? null);
      })
      .catch(() => {});
    return () => c.abort();
  }, []);

  // Esc closes the drawer and returns focus to the toggle.
  useEffect(() => {
    if (!drawerOpen) return;
    drawerRef.current?.querySelector('button')?.focus();
    const onKey = e => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const active = rooms.find(r => r.slug === activeSlug);

  return (
    <div className="shell-container">
      <div className="shell">
        <header className="topbar">
          <button
            ref={toggleRef}
            type="button"
            className="btn drawer-toggle"
            aria-expanded={drawerOpen}
            aria-controls="room-drawer"
            onClick={() => setDrawerOpen(o => !o)}
          >
            <span aria-hidden="true">☰</span>
            <span className="sr-only">{drawerOpen ? 'Đóng' : 'Mở'} danh sách phòng</span>
          </button>
          <h1 className="app-title">S3T Chat</h1>
          <p className={`conn conn-${conn}`} role="status">
            <span className="dot" aria-hidden="true" />
            {STATE_LABEL[conn] ?? conn}
          </p>
          <button type="button" className="btn" onClick={signOut}>
            Đăng xuất
          </button>
        </header>

        {drawerOpen && (
          <button
            type="button"
            className="scrim"
            aria-label="Đóng danh sách phòng"
            tabIndex={-1}
            onClick={() => setDrawerOpen(false)}
          />
        )}

        <nav id="room-drawer" ref={drawerRef} className="drawer" data-open={drawerOpen} aria-label="Phòng chat">
          <h2 className="drawer-title">Phòng</h2>
          <ul className="room-list">
            {rooms.map(r => (
              <li key={r.slug}>
                <button
                  type="button"
                  className="room-btn"
                  aria-current={r.slug === activeSlug ? 'page' : undefined}
                  onClick={() => {
                    setActiveSlug(r.slug);
                    setDrawerOpen(false);
                  }}
                >
                  <span className="room-name">{r.name}</span>
                  <span className="room-tag">{r.tag}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="me">
            Đăng nhập: <strong>{user.displayName || user.email}</strong>
          </p>
        </nav>

        <main className="main" id="main">
          {active ? <RoomView key={active.slug} room={active} user={user} /> : <p className="state">Đang tải phòng…</p>}
        </main>
      </div>
    </div>
  );
}
