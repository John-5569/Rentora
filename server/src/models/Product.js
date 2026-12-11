import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false }
);

const blockedRangeSchema = new mongoose.Schema({
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  reason: { type: String, trim: true }
});

const pricingSchema = new mongoose.Schema(
  {
    hourly: { type: Number, min: 0 },
    daily: { type: Number, required: true, min: 0 },
    weekly: { type: Number, min: 0 },
    monthly: { type: Number, min: 0 },
    currency: { type: String, default: 'INR' }
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    country: { type: String, default: 'India' },
    point: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number], default: undefined }
    }
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 4000 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategory: { type: String, trim: true },
    brand: { type: String, trim: true },
    model: { type: String, trim: true },
    images: { type: [imageSchema], validate: (value) => value.length <= 8 },
    specifications: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    condition: { type: String, enum: ['new', 'like_new', 'good', 'fair'], default: 'good' },
    pricing: { type: pricingSchema, required: true },
    securityDeposit: { type: Number, default: 0, min: 0 },
    location: { type: locationSchema, required: true },
    blockedDates: [blockedRangeSchema],
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending'
    },
    isActive: { type: Boolean, default: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    reportCount: { type: Number, default: 0 },
    bookingLock: { type: String, default: null, select: false },
    bookingLockExpiresAt: { type: Date, default: null, select: false }
  },
  { timestamps: true }
);

productSchema.index(
  { title: 'text', description: 'text', brand: 'text', model: 'text', 'location.city': 'text' },
  { weights: { title: 10, brand: 5, model: 4, 'location.city': 3, description: 1 } }
);
productSchema.index({ 'location.point': '2dsphere' }, { sparse: true });
productSchema.index({ status: 1, isActive: 1, category: 1, 'pricing.daily': 1 });
productSchema.index({ status: 1, isActive: 1, createdAt: -1 });
productSchema.index({ status: 1, isActive: 1, ratingAverage: -1 });
productSchema.index({ owner: 1, status: 1, createdAt: -1 });

applyJsonTransform(productSchema);

export const Product = mongoose.model('Product', productSchema);
