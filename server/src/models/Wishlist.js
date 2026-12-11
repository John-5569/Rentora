import mongoose from 'mongoose';
import { applyJsonTransform } from './plugins/jsonTransform.js';

const wishlistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true }
  },
  { timestamps: true }
);

wishlistSchema.index({ user: 1, product: 1 }, { unique: true });
wishlistSchema.index({ user: 1, createdAt: -1 });

applyJsonTransform(wishlistSchema);

export const Wishlist = mongoose.model('Wishlist', wishlistSchema);
