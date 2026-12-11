import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const disputeSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    against: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: {
      type: String,
      enum: ['damage', 'not_returned', 'not_as_described', 'late_return', 'payment', 'other'],
      required: true
    },
    description: { type: String, required: true, maxlength: 2000 },
    status: { type: String, enum: ['open', 'under_review', 'resolved', 'dismissed'], default: 'open' },
    resolution: String,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: Date
  },
  { timestamps: true }
);

disputeSchema.index({ status: 1, createdAt: -1 });
disputeSchema.index({ booking: 1 });
disputeSchema.index({ raisedBy: 1, createdAt: -1 });
disputeSchema.index({ against: 1, createdAt: -1 });

applyJsonTransform(disputeSchema);

export const Dispute = mongoose.model('Dispute', disputeSchema);
