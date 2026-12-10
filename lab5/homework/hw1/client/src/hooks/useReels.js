import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

/**
 * Loads the evidence archive once. Every request owns an AbortController so
 * a retry or unmount cancels the in-flight fetch (no setState on stale data).
 * Filtering is NOT done here — it is derived during render (see App.jsx).
 */
export function useReels() {
  const [reels, setReels] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    api
      .listReels(controller.signal)
      .then(data => {
        setReels(data);
        setStatus('ready');
      })
      .catch(err => {
        if (err.name === 'AbortError') return;
        setError(err);
        setStatus('error');
      });
    return () => controller.abort();
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey(k => k + 1), []);
  const patchReel = useCallback(
    (id, patch) => setReels(list => list.map(r => (r._id === id ? { ...r, ...patch } : r))),
    []
  );

  return { reels, status, error, reload, patchReel };
}
