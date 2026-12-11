import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    provider: { type: String, enum: ['stripe', 'mock'], required: true },
    providerPaymentId: { type: String, unique: true, sparse: true },
    status: {
      type: String,
      enum: ['requires_payment', 'processing', 'succeeded', 'failed', 'refunded', 'partially_refunded'],
      default: 'requires_payment'
    },
    refundedAmount: { type: Number, default: 0, min: 0 },
    processedEventIds: [String],
    failureReason: String
  },
  { timestamps: true }
);

paymentSchema.index({ customer: 1, createdAt: -1 });

applyJsonTransform(paymentSchema);

export const Payment = mongoose.model('Payment', paymentSchema);
