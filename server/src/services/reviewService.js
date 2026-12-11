import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPagination } from './productQuery.js';

export const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: '$product', average: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  const average = stats[0] ? Math.round(stats[0].average * 100) / 100 : 0;
  const count = stats[0] ? stats[0].count : 0;
  await Product.updateOne({ _id: productId }, { ratingAverage: average, ratingCount: count });
  return { average, count };
};

export const getOwnerRatingSummary = async (ownerId) => {
  const stats = await Review.aggregate([
    { $match: { owner: new mongoose.Types.ObjectId(ownerId) } },
    { $group: { _id: '$owner', average: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  return {
    average: stats[0] ? Math.round(stats[0].average * 100) / 100 : 0,
    count: stats[0] ? stats[0].count : 0
  };
};

export const submitReview = async (customer, { bookingId, rating, comment }) => {
  const booking = await Booking.findById(bookingId).populate('product', 'title');
  if (!booking) throw ApiError.notFound('Booking not found');
  if (String(booking.customer) !== String(customer._id)) {
    throw ApiError.forbidden('You can only review your own completed bookings');
  }
  if (booking.status !== 'completed') {
    throw ApiError.badRequest('Reviews can only be submitted after rental completion');
  }

  const existing = await Review.exists({ booking: booking._id });
  if (existing) {
    throw ApiError.conflict('You have already reviewed this booking');
  }

  const productId = booking.product._id || booking.product;
  const review = await Review.create({
    booking: booking._id,
    product: productId,
    reviewer: customer._id,
    owner: booking.owner,
    rating,
    comment
  });

  await recalculateProductRating(productId);

  await Notification.create({
    user: booking.owner,
    type: 'review_received',
    title: 'New customer review',
    message: `${customer.name} rated "${booking.product.title || 'your item'}" ${rating}/5.`,
    link: `/owner/reviews`
  });

  return Review.findById(review._id)
    .populate('reviewer', 'name avatarUrl')
    .populate('product', 'title images');
};

export const listProductReviews = async (productId, { page, limit }) => {
  const filter = { product: productId };
  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('reviewer', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const listOwnerReviews = async (owner, { page, limit }) => {
  const filter = { owner: owner._id };
  const [items, total, summary] = await Promise.all([
    Review.find(filter)
      .populate('reviewer', 'name avatarUrl')
      .populate('product', 'title images')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.countDocuments(filter),
    getOwnerRatingSummary(owner._id)
  ]);
  return { items, summary, pagination: buildPagination({ page, limit }, total) };
};

export const listCustomerReviews = async (customer, { page, limit }) => {
  const filter = { reviewer: customer._id };
  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('product', 'title images')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Review.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const listFeaturedReviews = async () =>
  Review.find({ rating: { $gte: 4 }, comment: { $exists: true, $ne: '' } })
    .populate('reviewer', 'name')
    .populate('product', 'title')
    .sort({ rating: -1, createdAt: -1 })
    .limit(6);
