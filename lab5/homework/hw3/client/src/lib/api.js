import { auth } from './firebase.js';

export const API_BASE = import.meta.env.VITE_API_BASE || '';

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || `HTTP ${status}`);
    this.status = status;
    this.code = body?.error?.code;
  }
}

/**
 * fetch with `Authorization: Bearer <Firebase ID token>`.
 * On 401 it force-refreshes the token once and retries (expired-token case).
 */
export async function authFetch(path, { method = 'GET', body, signal } = {}, retried = false) {
  const user = auth?.currentUser;
  if (!user) throw new ApiError(401, { error: { code: 'NO_USER', message: 'Chưa đăng nhập' } });
  const token = await user.getIdToken(retried);
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (res.status === 401 && !retried) return authFetch(path, { method, body, signal }, true);
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json);
  return json;
}

export const chatApi = {
  rooms: signal => authFetch('/api/v3/rooms', { signal }).then(j => j.data),
  messages: (slug, { before, limit = 30 } = {}, signal) => {
    const q = new URLSearchParams({ limit: String(limit), ...(before ? { before } : {}) });
    return authFetch(`/api/v3/rooms/${encodeURIComponent(slug)}/messages?${q}`, { signal });
  },
  send: (slug, text, clientId) =>
    authFetch(`/api/v3/rooms/${encodeURIComponent(slug)}/messages`, { method: 'POST', body: { text, clientId } }).then(
      j => j.data
    )
};
