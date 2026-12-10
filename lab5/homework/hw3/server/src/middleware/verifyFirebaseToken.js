import { getAdminAuth } from '../lib/firebaseAdmin.js';

const BEARER_RE = /^Bearer ([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/;

const unauthorized = (res, code, message) =>
  res
    .status(401)
    .set('WWW-Authenticate', `Bearer realm="api", error="invalid_token"`)
    .json({ error: { code, message } });

/**
 * Express 5 guard: `Authorization: Bearer <Firebase ID token>`.
 * Missing / malformed / expired / revoked tokens → HTTP 401.
 * `verifyIdToken` is injectable so the guard can be unit-tested offline.
 */
export function createVerifyFirebaseToken({
  verifyIdToken = (token, checkRevoked) => getAdminAuth().verifyIdToken(token, checkRevoked),
  checkRevoked = true
} = {}) {
  return async function verifyFirebaseToken(req, res, next) {
    const match = BEARER_RE.exec(req.get('Authorization') || '');
    if (!match) return unauthorized(res, 'NO_TOKEN', 'Missing or malformed Bearer token');
    try {
      const decoded = await verifyIdToken(match[1], checkRevoked);
      req.user = {
        uid: decoded.uid,
        name: decoded.name || decoded.email?.split('@')[0] || 'Ẩn danh',
        photoURL: decoded.picture || null,
        email: decoded.email || null
      };
      return next();
    } catch (err) {
      const code = err?.code === 'auth/id-token-expired' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
      return unauthorized(res, code, 'Firebase ID token is invalid or expired');
    }
  };
}

export const verifyFirebaseToken = createVerifyFirebaseToken();
