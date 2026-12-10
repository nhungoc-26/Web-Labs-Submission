import mongoose from 'mongoose';

/**
 * One document per (reel, voter). The compound UNIQUE index is the source of
 * truth for idempotency: a second endorse by the same voter hits E11000.
 */
const appealSignatureSchema = new mongoose.Schema(
  {
    reelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reel', required: true },
    voterHash: { type: String, required: true, match: /^[a-f0-9]{64}$/ }
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true, name: 'uniq_reel_voter' });

export const AppealSignature =
  mongoose.models.AppealSignature || mongoose.model('AppealSignature', appealSignatureSchema);
