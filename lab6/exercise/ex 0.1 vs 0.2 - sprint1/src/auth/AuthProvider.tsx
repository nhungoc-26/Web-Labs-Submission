import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '../lib/firebase';
import type { Credentials, Registration } from '../lib/schemas';

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  signIn: (c: Credentials) => Promise<void>;
  register: (r: Registration) => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Without Firebase config there is nothing to wait for – derive the initial value instead of
  // setting it inside the effect.
  const [ready, setReady] = useState(() => getFirebaseAuth() === null);

  // Exercise 0.1 – legacy p.5 used useEffect(..., [user, username]): every keystroke in the
  // username field re-subscribed onAuthStateChanged. Subscribe exactly ONCE and clean up.
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (next) => {
      setUser(next);
      setReady(true);
    });
    return unsubscribe;
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const requireAuth = () => {
      const auth = getFirebaseAuth();
      if (!auth) throw new Error('Firebase chưa được cấu hình (thiếu VITE_FIREBASE_*).');
      return auth;
    };
    return {
      user,
      ready,
      async signIn({ email, password }) {
        await signInWithEmailAndPassword(requireAuth(), email, password);
      },
      async register({ email, password, username }) {
        // displayName is set once on submit – never inside an effect keyed on the input value.
        const cred = await createUserWithEmailAndPassword(requireAuth(), email, password);
        await updateProfile(cred.user, { displayName: username });
        setUser({ ...cred.user, displayName: username } as User);
      },
      async logout() {
        await signOut(requireAuth());
      },
      async getIdToken() {
        return user ? user.getIdToken() : null;
      },
    };
  }, [user, ready]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
