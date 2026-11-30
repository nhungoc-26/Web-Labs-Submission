// Gán role (custom claim) cho 1 tài khoản Firebase.
// Dùng: npm run set-role -- <uid> <supporter|player|moderator>
// Người dùng cần đăng xuất / đăng nhập lại để token mới có role.
import { loadConfig } from '../src/config.js';
import { initFirebaseAdmin } from '../src/lib/firebaseAdmin.js';
import { ROLES } from '../src/models/Message.js';

const [uid, role] = process.argv.slice(2);
if (!uid || !ROLES.includes(role)) {
  console.error(`Cách dùng: npm run set-role -- <uid> <${ROLES.join('|')}>`);
  process.exit(1);
}

const adminAuth = initFirebaseAdmin(loadConfig().firebase);
await adminAuth.setCustomUserClaims(uid, { role });
console.log(`✅ Đã gán role "${role}" cho ${uid}`);
