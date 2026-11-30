// Gọi backend Exercise 1.2. Không cấu hình VITE_API_URL -> trả về null
// để UI dùng dữ liệu mẫu / đếm cục bộ.
export const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

async function request(path, options) {
  const res = await fetch(`${API_URL}${path}`, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export function fetchReels(signal) {
  if (!API_URL) return Promise.resolve(null);
  return request('/api/v2/reels', { signal });
}

export function fetchReel(id, signal) {
  if (!API_URL) return Promise.resolve(null);
  return request(`/api/v2/reels/${id}`, { signal });
}

// PATCH /api/v2/reels/:id/endorse – server tăng nguyên tử bằng $inc
export function endorseReel(id) {
  if (!API_URL) return Promise.resolve(null);
  return request(`/api/v2/reels/${id}/endorse`, { method: 'PATCH' });
}
