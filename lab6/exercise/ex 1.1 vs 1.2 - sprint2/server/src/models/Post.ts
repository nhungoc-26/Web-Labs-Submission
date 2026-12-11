import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';

// Exercise 1.2 – strict schema, explicit timestamps, compound index for the feed query.
const PostSchema = new Schema(
  {
    authorUid: { type: String, required: true, index: true },
    authorName: { type: String, required: true, maxlength: 64 },
    caption: { type: String, required: true, trim: true, maxlength: 2000 },
    mediaUrl: { type: String, default: null },
    likes: { type: [String], default: [] },
    verifiedBy: { type: [String], default: [] },
  },
  { timestamps: true, strict: 'throw' },
);

// Feed: newest first, cursor pagination on createdAt with _id as tie-breaker.
PostSchema.index({ createdAt: -1, _id: -1 });
// Profile view: one author's posts, newest first.
PostSchema.index({ authorUid: 1, createdAt: -1 });

export type PostAttrs = InferSchemaType<typeof PostSchema>;
export type PostDoc = HydratedDocument<PostAttrs>;
export const PostModel = model('Post', PostSchema);

export function toPostDTO(doc: PostDoc) {
  return {
    _id: doc._id.toString(),
    authorUid: doc.authorUid,
    authorName: doc.authorName,
    caption: doc.caption,
    mediaUrl: doc.mediaUrl ?? null,
    likes: doc.likes,
    verifiedBy: doc.verifiedBy,
    createdAt: doc.createdAt.toISOString(),
  };
}
export type PostDTO = ReturnType<typeof toPostDTO>;
