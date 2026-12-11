import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as wishlistService from '../services/wishlistService.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await wishlistService.listWishlist(req.user, req.query);
  sendSuccess(res, { products: items }, 'Wishlist retrieved', 200, pagination);
});

export const ids = asyncHandler(async (req, res) => {
  const productIds = await wishlistService.getWishlistIds(req.user);
  sendSuccess(res, { productIds });
});

export const add = asyncHandler(async (req, res) => {
  const productIds = await wishlistService.addToWishlist(req.user, req.params.productId);
  sendSuccess(res, { productIds }, 'Added to wishlist', 201);
});

export const remove = asyncHandler(async (req, res) => {
  const productIds = await wishlistService.removeFromWishlist(req.user, req.params.productId);
  sendSuccess(res, { productIds }, 'Removed from wishlist');
});
