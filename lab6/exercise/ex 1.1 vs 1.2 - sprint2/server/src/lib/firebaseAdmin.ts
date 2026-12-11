import { cert, getApps, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { Env } from '../env.js';
import type { TokenVerifier } from '../middleware/auth.js';

export function createFirebaseVerifier(env: Env): TokenVerifier {
  if (getApps().length === 0) {
    initializeApp({
      credential:
        env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY && env.FIREBASE_PROJECT_ID
          ? cert({
              projectId: env.FIREBASE_PROJECT_ID,
              clientEmail: env.FIREBASE_CLIENT_EMAIL,
              privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
            })
          : applicationDefault(),
    });
  }
  const auth = getAuth();
  return async (idToken) => {
    const decoded = await auth.verifyIdToken(idToken, true); // checkRevoked
    return {
      uid: decoded.uid,
      name: (decoded.name as string | undefined) ?? decoded.email?.split('@')[0] ?? 'anonymous',
      moderator: decoded.moderator === true,
    };
  };
}
