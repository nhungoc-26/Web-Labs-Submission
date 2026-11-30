// Giới hạn tần suất gửi tin theo uid (sliding window, lưu trong RAM).
// Đủ cho bài lab 1 instance; production nhiều instance thì dùng Redis.
export function rateLimitByUser({ limit = 10, windowMs = 60_000 } = {}) {
  const hits = new Map(); // uid -> mảng timestamp

  return function rateLimit(req, res, next) {
    const key = req.user?.uid ?? req.ip;
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

    if (recent.length >= limit) {
      const retryAfter = Math.ceil((windowMs - (now - recent[0])) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: `Gửi quá nhanh, thử lại sau ${retryAfter}s` });
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
}
