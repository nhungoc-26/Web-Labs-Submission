import { firebaseConfigured } from './lib/firebase.js';
import { AuthProvider, useAuth } from './auth/AuthProvider.jsx';
import { LoginScreen } from './components/LoginScreen.jsx';
import { ChatShell } from './components/ChatShell.jsx';

function Gate() {
  const { user } = useAuth();
  if (user === undefined) {
    return (
      <main className="login">
        <p className="state" aria-busy="true">
          Đang kiểm tra phiên đăng nhập…
        </p>
      </main>
    );
  }
  return user ? <ChatShell /> : <LoginScreen />;
}

export default function App() {
  if (!firebaseConfigured) {
    return (
      <main className="login">
        <div className="login-card" role="alert">
          <h1>Thiếu cấu hình Firebase</h1>
          <p>
            Sao chép <code>.env.example</code> thành <code>.env</code> và điền các biến <code>VITE_FIREBASE_*</code>.
          </p>
        </div>
      </main>
    );
  }
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
