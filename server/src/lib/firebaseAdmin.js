import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export function initFirebaseAdmin({ projectId, clientEmail, privateKey }) {
  const app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  return getAuth(app);
}
