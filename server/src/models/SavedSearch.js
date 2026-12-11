import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const savedSearchSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    filters: { type: mongoose.Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);

savedSearchSchema.index({ user: 1, createdAt: -1 });

applyJsonTransform(savedSearchSchema);

export const SavedSearch = mongoose.model('SavedSearch', savedSearchSchema);
