// ============================================================
// Firebase v10+ MODULAR SDK (tree-shakable)
// ❌ Bản cũ (v8 namespace):
//    import firebase from 'firebase/app'; import 'firebase/auth';
//    firebase.initializeApp({ apiKey: 'AIza...hardcoded' });
//    firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());
// ✅ Bản mới: import từng hàm, config lấy từ import.meta.env.
// ============================================================
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;

const provider = new GoogleAuthProvider();

export function loginWithGoogle() {
  if (!auth) throw new Error('Firebase chưa được cấu hình (client/.env)');
  return signInWithPopup(auth, provider);
}

export function logout() {
  return auth ? signOut(auth) : Promise.resolve();
}

export function subscribeAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback); // trả về hàm unsubscribe
}

export async function getIdToken() {
  const user = auth?.currentUser;
  if (!user) throw new Error('Chưa đăng nhập');
  return user.getIdToken(); // SDK tự làm mới token khi gần hết hạn
}
