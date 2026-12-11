import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as reviewService from '../services/reviewService.js';

export const create = asyncHandler(async (req, res) => {
  const review = await reviewService.submitReview(req.user, req.body);
  sendSuccess(res, { review }, 'Review submitted', 201);
});

export const listForProduct = asyncHandler(async (req, res) => {
  const { items, pagination } = await reviewService.listProductReviews(req.params.productId, req.query);
  sendSuccess(res, { reviews: items }, 'Reviews retrieved', 200, pagination);
});

export const listForOwner = asyncHandler(async (req, res) => {
  const { items, summary, pagination } = await reviewService.listOwnerReviews(req.user, req.query);
  sendSuccess(res, { reviews: items, summary }, 'Owner reviews retrieved', 200, pagination);
});

export const listMine = asyncHandler(async (req, res) => {
  const { items, pagination } = await reviewService.listCustomerReviews(req.user, req.query);
  sendSuccess(res, { reviews: items }, 'Reviews retrieved', 200, pagination);
});

export const listFeatured = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listFeaturedReviews();
  sendSuccess(res, { reviews });
});
