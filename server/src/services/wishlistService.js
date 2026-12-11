import { Wishlist } from '../models/Wishlist.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPagination } from './productQuery.js';

export const listWishlist = async (user, { page, limit }) => {
  const filter = { user: user._id };
  const [items, total] = await Promise.all([
    Wishlist.find(filter)
      .populate({
        path: 'product',
        populate: [
          { path: 'owner', select: 'name ownerVerified' },
          { path: 'category', select: 'name slug' }
        ]
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Wishlist.countDocuments(filter)
  ]);

  const products = items.map((entry) => entry.product).filter(Boolean);
  return { items: products, pagination: buildPagination({ page, limit }, total) };
};

export const getWishlistIds = async (user) => {
  const entries = await Wishlist.find({ user: user._id }).select('product');
  return entries.map((entry) => String(entry.product));
};

export const addToWishlist = async (user, productId) => {
  const product = await Product.findOne({ _id: productId, status: 'approved', isActive: true });
  if (!product) throw ApiError.notFound('Product not found');
  await Wishlist.updateOne(
    { user: user._id, product: product._id },
    { $setOnInsert: { user: user._id, product: product._id } },
    { upsert: true }
  );
  return getWishlistIds(user);
};

export const removeFromWishlist = async (user, productId) => {
  await Wishlist.deleteOne({ user: user._id, product: productId });
  return getWishlistIds(user);
};
