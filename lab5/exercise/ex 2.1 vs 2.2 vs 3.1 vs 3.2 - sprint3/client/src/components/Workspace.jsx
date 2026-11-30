import { useState } from 'react';
import { Bot, Hash, LogOut, X } from 'lucide-react';
import { logout } from '../lib/firebase.js';
import { ROOMS } from '../lib/rooms.js';
import { getModelContext } from '../lib/webmcp.js';
import { useEvidenceMcp } from '../hooks/useEvidenceMcp.js';
import { useSupportMcp } from '../hooks/useSupportMcp.js';
import { ChatRoom } from './ChatRoom.jsx';
import { AgentPanel } from './AgentPanel.jsx';
import styles from './Workspace.module.css';

export function Workspace({ user }) {
  const [roomId, setRoomId] = useState(ROOMS[0].id);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Sprint 3: đăng ký 2 WebMCP tool khi đã đăng nhập
  useEvidenceMcp(); // Ex 3.1 – chỉ đọc
  useSupportMcp(); // Ex 3.2 – thay đổi state, bắt buộc người dùng duyệt

  const isShim = Boolean(getModelContext()?.__shim);
  const room = ROOMS.find((r) => r.id === roomId);

  return (
    <>
      <a href="#chat" className={styles.skip}>Bỏ qua tới khung chat</a>

      <div className={styles.shell}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <p className={styles.eyebrow}>Sprint 3 · Agentic Chat Workspace</p>
            <h1 className={styles.title}>#JusticeForHimassTanVuu</h1>
          </div>
          <div className={styles.user}>
            <span>{user.displayName || user.email}</span>
            <button type="button" className={styles.iconButton} onClick={logout}>
              <LogOut size={18} aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </header>

        <nav className={styles.sidebar} aria-label="Phòng chat">
          <ul className={styles.roomList}>
            {ROOMS.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className={`${styles.room} ${r.id === roomId ? styles.roomActive : ''}`}
                  aria-current={r.id === roomId ? 'page' : undefined}
                  onClick={() => setRoomId(r.id)}
                >
                  <Hash size={16} aria-hidden="true" />
                  {r.name.replace('#', '')}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main id="chat" className={styles.main} tabIndex={-1}>
          {/* key = roomId: đổi phòng -> reset state tin nhắn, không cần effect */}
          <ChatRoom key={roomId} room={room} />
        </main>

        <aside className={styles.agent} aria-label="Agent panel">
          <AgentPanel isShim={isShim} />
        </aside>
      </div>

      <button
        type="button"
        className={styles.agentToggle}
        onClick={() => setDrawerOpen(true)}
        aria-expanded={drawerOpen}
        aria-controls="agent-drawer"
      >
        <Bot size={18} aria-hidden="true" /> Agent
      </button>
      {drawerOpen && (
        <aside id="agent-drawer" className={styles.agentDrawer} aria-label="Agent panel">
          <div className="flex justify-end p-2">
            <button type="button" className={styles.iconButton} onClick={() => setDrawerOpen(false)}>
              <X size={18} aria-hidden="true" />
              <span>Đóng</span>
            </button>
          </div>
          <AgentPanel isShim={isShim} />
        </aside>
      )}
    </>
  );
}
