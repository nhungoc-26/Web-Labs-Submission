import { useState } from 'react';
import { LogIn, Loader2 } from 'lucide-react';
import { isFirebaseConfigured, loginWithGoogle } from '../lib/firebase.js';
import styles from './Login.module.css';

export function LoginScreen() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    setBusy(true);
    setError('');
    try {
      await loginWithGoogle();
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.screen}>
      <section className={styles.card} aria-labelledby="login-title">
        <p className={styles.eyebrow}>Real-time Agentic Workspace</p>
        <h1 id="login-title" className={styles.title}>#JusticeForHimassTanVuu</h1>
        <p className={styles.text}>
          Đăng nhập để tham gia phòng chat. Danh tính của bạn được server xác minh bằng Firebase ID token.
        </p>

        {isFirebaseConfigured ? (
          <button type="button" className={styles.button} onClick={handleLogin} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />}
            {busy ? 'Đang mở cửa sổ đăng nhập…' : 'Đăng nhập với Google'}
          </button>
        ) : (
          <ol className={styles.setup}>
            <li>Copy <code className={styles.code}>client/.env.example</code> thành <code className={styles.code}>client/.env</code>.</li>
            <li>Điền các biến <code className={styles.code}>VITE_FIREBASE_*</code> và <code className={styles.code}>VITE_PUSHER_*</code>.</li>
            <li>Tắt rồi chạy lại <code className={styles.code}>npm run dev</code>.</li>
          </ol>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
