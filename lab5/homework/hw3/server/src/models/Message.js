import mongoose from 'mongoose';
import { ROOM_SLUGS } from '../lib/rooms.js';

const messageSchema = new mongoose.Schema(
  {
    room: { type: String, required: true, enum: ROOM_SLUGS },
    text: { type: String, required: true, minlength: 1, maxlength: 1000 },
    author: {
      uid: { type: String, required: true },
      name: { type: String, required: true, maxlength: 80 },
      photoURL: { type: String, maxlength: 500 }
    },
    clientId: { type: String, maxlength: 64 } // client-generated id for optimistic UI dedupe
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

// Newest-first paging per room.
messageSchema.index({ room: 1, createdAt: -1, _id: -1 });
// Retry-safe sends: the same client message is stored once.
messageSchema.index({ 'author.uid': 1, clientId: 1 }, { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } });

export function toPublicMessage(doc) {
  return {
    _id: String(doc._id),
    room: doc.room,
    text: doc.text,
    author: { uid: doc.author.uid, name: doc.author.name, photoURL: doc.author.photoURL || null },
    clientId: doc.clientId || null,
    createdAt: new Date(doc.createdAt).toISOString()
  };
}

export const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);
