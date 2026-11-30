import { getIdToken } from './firebase.js';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// Mọi request đều gắn Firebase ID token -> server xác minh bằng firebase-admin
async function authFetch(path, { signal, method = 'GET', body } = {}) {
  const token = await getIdToken();
  const res = await fetch(`${API_URL}${path}`, {
    method,
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export function getMessages(roomId, signal) {
  return authFetch(`/api/rooms/${encodeURIComponent(roomId)}/messages`, { signal });
}

// origin: 'human' (người gõ) | 'agent' (AI agent soạn, người dùng đã duyệt)
export function postMessageToApi(roomId, text, { origin = 'human' } = {}) {
  return authFetch(`/api/rooms/${encodeURIComponent(roomId)}/messages`, {
    method: 'POST',
    body: { text, origin },
  });
}
