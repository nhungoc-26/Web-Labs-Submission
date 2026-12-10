import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { watchAuth, signInWithGoogle, signOut } from '../lib/firebase.js';
import { disconnectPusher } from '../realtime/pusherClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = resolving, null = signed out

  useEffect(
    () =>
      watchAuth(u => {
        setUser(u ?? null);
        if (!u) disconnectPusher(); // no socket for signed-out users
      }),
    []
  );

  const value = useMemo(
    () => ({
      user,
      signIn: signInWithGoogle,
      signOut,
      /** Fresh (auto-refreshed) Firebase ID token for the Bearer header. */
      getToken: (forceRefresh = false) => user?.getIdToken(forceRefresh) ?? Promise.resolve(null)
    }),
    [user]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
