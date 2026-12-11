import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    readAt: Date
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: 1 });
messageSchema.index({ conversation: 1, readAt: 1, sender: 1 });

applyJsonTransform(messageSchema);

export const Message = mongoose.model('Message', messageSchema);
