import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      validate: (value) => value.length === 2
    },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    lastMessage: String,
    lastMessageAt: Date
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

applyJsonTransform(conversationSchema);

export const Conversation = mongoose.model('Conversation', conversationSchema);
