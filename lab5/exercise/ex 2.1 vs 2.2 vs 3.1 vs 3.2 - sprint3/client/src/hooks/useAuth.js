import { useEffect, useState } from 'react';
import { subscribeAuth } from '../lib/firebase.js';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeAuth((u) => {
      setUser(u);
      setReady(true);
    });
    return unsubscribe; // gỡ listener khi unmount
  }, []);

  return { user, ready };
}
