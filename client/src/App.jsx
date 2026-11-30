import { Loader2 } from 'lucide-react';
import { useAuth } from './hooks/useAuth.js';
import { LoginScreen } from './components/LoginScreen.jsx';
import { Workspace } from './components/Workspace.jsx';
import { ConsentDialog } from './components/ConsentDialog.jsx';

export default function App() {
  const { user, ready } = useAuth();

  return (
    <>
      {!ready ? (
        <p className="grid h-full place-items-center text-muted" role="status">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="animate-spin" size={20} aria-hidden="true" /> Đang kiểm tra đăng nhập…
          </span>
        </p>
      ) : user ? (
        <Workspace user={user} />
      ) : (
        <LoginScreen />
      )}
      {/* Modal xác nhận cho mọi hành động agent làm thay đổi state */}
      <ConsentDialog />
    </>
  );
}
