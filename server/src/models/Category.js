import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const specFieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: ['text', 'number', 'select', 'boolean'], default: 'text' },
    options: [String],
    required: { type: Boolean, default: false }
  },
  { _id: false }
);

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: String,
    icon: String,
    imageUrl: String,
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    subcategories: [{ type: String, trim: true }],
    specFields: [specFieldSchema],
    supportsHourly: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 }
  },
  { timestamps: true }
);

categorySchema.index({ isActive: 1, sortOrder: 1 });

applyJsonTransform(categorySchema);

export const Category = mongoose.model('Category', categorySchema);
