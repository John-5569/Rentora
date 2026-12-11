import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    type: {
      type: String,
      enum: ['rental_payment', 'owner_earning', 'platform_fee', 'deposit_hold', 'deposit_release', 'refund'],
      required: true
    },
    direction: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    description: String
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, type: 1, createdAt: -1 });
transactionSchema.index({ type: 1, createdAt: -1 });
transactionSchema.index({ booking: 1, type: 1 });

applyJsonTransform(transactionSchema);

export const Transaction = mongoose.model('Transaction', transactionSchema);
