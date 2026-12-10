import mongoose from 'mongoose';
import { CLIP_STAGES } from '../data/caseData.js';

const telemetrySchema = new mongoose.Schema(
  {
    fps: { type: Number, required: true, min: 0, max: 360 },
    verticalRecoilDeg: { type: Number, required: true },
    syncOffsetMs: { type: Number, required: true },
    // Per-second samples used by HW2's queryEvidenceTelemetry tool
    samples: [
      {
        _id: false,
        t: Number, // seconds from clip start
        fps: Number,
        verticalRecoilDeg: Number,
        syncOffsetMs: Number
      }
    ],
    synthetic: { type: Boolean, default: true }
  },
  { _id: false }
);

const reelSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    player: { type: String, required: true, enum: ['Himass', 'TanVuu'], index: true },
    stage: { type: String, required: true, enum: CLIP_STAGES, index: true },
    tournament: { type: String, default: 'PUBG Asia Stars 2026' },
    videoUrl: { type: String, required: true },
    posterUrl: String,
    durationSec: Number,
    // Wall-clock time the clip starts (UTC). Used by compareBanTimeline (HW2).
    recordedAt: { type: Date, required: true },
    telemetry: { type: telemetrySchema, required: true },
    demo: { type: Boolean, default: true }, // placeholder footage, not real match video
    endorsements: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true, versionKey: false }
);

reelSchema.index({ player: 1, stage: 1, recordedAt: 1 });

export const Reel = mongoose.models.Reel || mongoose.model('Reel', reelSchema);
