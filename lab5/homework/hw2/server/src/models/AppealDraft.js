import mongoose from 'mongoose';

const appealDraftSchema = new mongoose.Schema(
  {
    player: { type: String, enum: ['Himass', 'TanVuu'], required: true },
    reelIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Reel' }],
    tone: { type: String, enum: ['formal', 'concise'], default: 'formal' },
    language: { type: String, enum: ['vi', 'en'], default: 'vi' },
    authorAlias: { type: String, required: true, maxlength: 40 },
    statement: { type: String, required: true, maxlength: 1200 },
    body: { type: String, required: true },
    // Audit trail: who committed it and how consent was obtained.
    origin: { type: String, enum: ['agent', 'human'], required: true },
    consent: {
      method: { type: String, enum: ['requestUserInteraction', 'ui-dialog'], required: true },
      at: { type: Date, required: true }
    },
    status: { type: String, enum: ['draft'], default: 'draft' }
  },
  { timestamps: true, versionKey: false }
);

export const AppealDraft = mongoose.models.AppealDraft || mongoose.model('AppealDraft', appealDraftSchema);
