const API_BASE = import.meta.env.VITE_API_BASE || '';

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    signal,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json);
  return json.data;
}

const qs = obj =>
  new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null)).toString();

export const api = {
  listReels: signal => request('/api/v2/reels', { signal }),
  telemetry: (input, signal) => request(`/api/v2/telemetry?${qs(input)}`, { signal }),
  compareTimeline: (input, signal) => request(`/api/v2/ban-timeline/compare?${qs(input)}`, { signal }),
  previewAppeal: input => request('/api/v2/appeals/preview', { method: 'POST', body: { input } }),
  commitAppeal: payload => request('/api/v2/appeals/drafts', { method: 'POST', body: payload })
};
