import mongoose from 'mongoose';
import { ROOM_IDS } from '../rooms.js';

// ============================================================
// SCHEMA NORMALIZATION
// ❌ Bản cũ (slide 30–32): { name, message, timestamp, received }
//    toàn field tự do, không validate, client tự khai tên người gửi.
// ✅ Bản mới: roomId, senderUid, senderName, role có cấu trúc + timestamps: true.
//    senderUid/senderName lấy từ Firebase ID token ĐÃ XÁC MINH ở server.
// ============================================================
export const ROLES = ['supporter', 'player', 'moderator'];
export const ORIGINS = ['human', 'agent'];

const messageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      enum: { values: ROOM_IDS, message: 'roomId không hợp lệ' },
      index: true,
    },
    senderUid: { type: String, required: true, immutable: true },
    senderName: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, enum: ROLES, default: 'supporter' },
    // Tin do AI agent soạn (đã được người dùng duyệt) hay do người gõ
    origin: { type: String, enum: ORIGINS, default: 'human' },
    text: {
      type: String,
      required: [true, 'text là bắt buộc'],
      trim: true,
      minlength: 1,
      maxlength: [1000, 'Tin nhắn tối đa 1000 ký tự'],
    },
  },
  { timestamps: true, strict: 'throw' }
);

messageSchema.index({ roomId: 1, createdAt: -1 });

export const Message = mongoose.model('Message', messageSchema);
