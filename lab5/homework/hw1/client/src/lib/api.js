const API_BASE = import.meta.env.VITE_API_BASE || '';

/** Anonymous, per-browser voter id (server only stores its salted hash). */
export function getVoterId() {
  const KEY = 'jfht.voterId';
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID().replace(/-/g, '');
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    // Storage blocked (private mode / sandbox): fall back to a session-only id.
    getVoterId.mem ??= crypto.randomUUID().replace(/-/g, '');
    return getVoterId.mem;
  }
}

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

async function request(path, { signal, method = 'GET', body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    signal,
    headers: {
      'X-Voter-Id': getVoterId(),
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json);
  return json.data;
}

export const api = {
  listReels: signal => request('/api/v2/reels', { signal }),
  getCase: signal => request('/api/v2/case', { signal }),
  endorse: id => request(`/api/v2/reels/${encodeURIComponent(id)}/endorse`, { method: 'PATCH' })
};
