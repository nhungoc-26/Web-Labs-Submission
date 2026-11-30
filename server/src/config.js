// ============================================================
// PRODUCTION SECURITY: mọi key runtime lấy từ process.env.
// Không hard-code secret. Thiếu biến bắt buộc -> throw ngay khi khởi động
// (fail fast) thay vì chạy nửa vời rồi lỗi lúc có request.
// ============================================================
const REQUIRED = [
  'MONGODB_URI',
  'PUSHER_APP_ID',
  'PUSHER_KEY',
  'PUSHER_SECRET',
  'PUSHER_CLUSTER',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
];

export function loadConfig(env = process.env) {
  const missing = REQUIRED.filter((key) => !env[key]?.trim());
  if (missing.length) {
    throw new Error(`Thiếu biến môi trường: ${missing.join(', ')} (xem .env.example)`);
  }

  return {
    port: Number(env.PORT) || 5000,
    corsOrigin: env.CORS_ORIGIN?.split(',').map((s) => s.trim()) ?? true,
    mongoUri: env.MONGODB_URI,
    pusher: {
      appId: env.PUSHER_APP_ID,
      key: env.PUSHER_KEY,
      secret: env.PUSHER_SECRET,
      cluster: env.PUSHER_CLUSTER,
    },
    firebase: {
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      // .env lưu xuống dòng dạng "\n" -> đổi lại thành ký tự xuống dòng thật
      privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    },
  };
}
