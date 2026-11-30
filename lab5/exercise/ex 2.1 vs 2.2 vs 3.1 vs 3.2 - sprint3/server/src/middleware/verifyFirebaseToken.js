import { ROLES } from '../models/Message.js';

// ============================================================
// Xác minh Firebase ID token phía server.
// - Header: Authorization: Bearer <idToken>
// - verifyIdToken kiểm tra chữ ký, hạn dùng, audience = project của mình.
// - checkRevoked = true: token của tài khoản đã bị thu hồi cũng bị chặn.
// - Danh tính (uid, tên, role) lấy từ token, KHÔNG tin dữ liệu client gửi lên.
// ============================================================
export function verifyFirebaseToken(adminAuth) {
  return async function requireAuth(req, res, next) {
    const match = (req.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ error: 'Missing bearer token' });
    }

    try {
      const decoded = await adminAuth.verifyIdToken(match[1], true);
      req.user = {
        uid: decoded.uid,
        name: decoded.name || decoded.email?.split('@')[0] || 'Ẩn danh',
        // role là custom claim do admin gán (npm run set-role), mặc định supporter
        role: ROLES.includes(decoded.role) ? decoded.role : 'supporter',
      };
      next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}
