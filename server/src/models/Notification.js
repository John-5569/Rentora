import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: String,
    readAt: Date
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, readAt: 1, createdAt: -1 });

applyJsonTransform(notificationSchema);

export const Notification = mongoose.model('Notification', notificationSchema);
