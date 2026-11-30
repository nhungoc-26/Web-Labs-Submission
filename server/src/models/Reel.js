import mongoose from 'mongoose';

export const PLAYERS = ['Himass', 'TanVuu'];

// SCHEMA CORRECTION:
//   Bản cũ:  likes: String            ❌ ("12" + 1 = "121", không validate được)
//   Bản mới: endorsements: Number, default 0, min 0  ✅
// Sprint 2: mỗi reel là 1 clip handcam POV, endorsements = số chữ ký kiến nghị.
const reelSchema = new mongoose.Schema(
  {
    player: {
      type: String,
      required: true,
      enum: { values: PLAYERS, message: 'player phải là Himass hoặc TanVuu' },
    },
    handle: { type: String, required: true, trim: true, maxlength: 50 },
    map: { type: String, default: 'Erangel', trim: true, maxlength: 40 },
    caption: { type: String, default: '', trim: true, maxlength: 300 },
    song: { type: String, default: 'Original Sound', trim: true, maxlength: 120 },
    videoUrl: {
      type: String,
      required: true,
      trim: true,
      match: [/^https?:\/\//, 'videoUrl phải là URL http(s)'],
    },
    endorsements: {
      type: Number,
      default: 0,
      min: [0, 'endorsements không được âm'],
      validate: {
        validator: Number.isInteger,
        message: 'endorsements phải là số nguyên',
      },
    },
  },
  {
    timestamps: true,
    // Không cho lưu field lạ (vd: likes cũ) vào document mới
    strict: 'throw',
  }
);

export const Reel = mongoose.model('Reel', reelSchema);
