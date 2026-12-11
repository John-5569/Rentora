import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

export const BOOKING_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'payment_pending',
  'confirmed',
  'active',
  'completed',
  'cancelled',
  'disputed'
];

export const BLOCKING_STATUSES = ['confirmed', 'active'];

const pricingSnapshotSchema = new mongoose.Schema(
  {
    unit: { type: String, enum: ['hour', 'day', 'week', 'month'], required: true },
    units: { type: Number, required: true },
    rate: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    securityDeposit: { type: Number, required: true },
    serviceFee: { type: Number, required: true },
    total: { type: Number, required: true },
    currency: { type: String, required: true }
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: BOOKING_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending' },
    pricing: { type: pricingSnapshotSchema, required: true },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded', 'partially_refunded', 'failed'],
      default: 'unpaid'
    },
    handover: {
      handedOverAt: Date,
      returnedAt: Date,
      handoverNote: String,
      returnNote: String
    },
    cancellation: {
      cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reason: String,
      cancelledAt: Date,
      refundAmount: Number
    },
    customerNote: { type: String, maxlength: 500 },
    statusHistory: [historySchema]
  },
  { timestamps: true }
);

bookingSchema.index({ product: 1, status: 1, startDate: 1, endDate: 1 });
bookingSchema.index({ customer: 1, status: 1, createdAt: -1 });
bookingSchema.index({ owner: 1, status: 1, createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });

applyJsonTransform(bookingSchema);

export const Booking = mongoose.model('Booking', bookingSchema);
