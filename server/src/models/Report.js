import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const reportSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: {
      type: String,
      enum: ['prohibited', 'misleading', 'damaged', 'spam', 'pricing', 'other'],
      required: true
    },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['open', 'reviewed', 'dismissed', 'action_taken'],
      default: 'open'
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    resolutionNote: { type: String, trim: true, maxlength: 500 }
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ product: 1, reporter: 1 });

applyJsonTransform(reportSchema);

export const Report = mongoose.model('Report', reportSchema);
