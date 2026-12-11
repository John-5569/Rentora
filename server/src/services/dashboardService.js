import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { Transaction } from '../models/Transaction.js';
import { Wishlist } from '../models/Wishlist.js';
import { buildPagination } from './productQuery.js';

export const getCustomerDashboard = async (customer) => {
  const customerId = new mongoose.Types.ObjectId(customer._id);

  const [statusCounts, wishlistCount, reviewsCount, spendAgg, recentBookings, recentPayments] = await Promise.all([
    Booking.aggregate([
      { $match: { customer: customerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Wishlist.countDocuments({ user: customerId }),
    Review.countDocuments({ reviewer: customerId }),
    Transaction.aggregate([
      { $match: { user: customerId, type: { $in: ['rental_payment', 'refund'] } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } }
    ]),
    Booking.find({ customer: customerId })
      .populate('product', 'title images pricing location')
      .populate('owner', 'name ownerVerified')
      .sort({ createdAt: -1 })
      .limit(5),
    Payment.find({ customer: customerId })
      .populate({ path: 'booking', select: 'startDate endDate status product', populate: { path: 'product', select: 'title' } })
      .sort({ createdAt: -1 })
      .limit(5)
  ]);

  const counts = Object.fromEntries(statusCounts.map((item) => [item._id, item.count]));
  const spendMap = Object.fromEntries(spendAgg.map((item) => [item._id, item.total]));

  return {
    stats: {
      upcomingRentals: counts.confirmed || 0,
      activeRentals: counts.active || 0,
      pendingRequests: (counts.pending || 0) + (counts.approved || 0) + (counts.payment_pending || 0),
      completedRentals: counts.completed || 0,
      cancelledBookings: counts.cancelled || 0,
      disputedBookings: counts.disputed || 0,
      wishlistCount,
      reviewsCount,
      totalSpent: Math.max(0, (spendMap.rental_payment || 0) - (spendMap.refund || 0))
    },
    recentBookings,
    recentPayments
  };
};

export const getOwnerDashboard = async (owner) => {
  const ownerId = new mongoose.Types.ObjectId(owner._id);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);
  sixMonthsAgo.setUTCDate(1);
  sixMonthsAgo.setUTCHours(0, 0, 0, 0);

  const [
    listingCounts,
    bookingCounts,
    earningsAgg,
    monthlyEarnings,
    recentTransactions,
    productPerformance,
    recentReviews
  ] = await Promise.all([
    Product.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Booking.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Transaction.aggregate([
      { $match: { user: ownerId, type: 'owner_earning' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]),
    Transaction.aggregate([
      { $match: { user: ownerId, type: 'owner_earning', createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          earnings: { $sum: '$amount' },
          bookings: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]),
    Transaction.find({ user: ownerId, type: { $in: ['owner_earning', 'platform_fee'] } })
      .populate({ path: 'booking', select: 'startDate endDate status product', populate: { path: 'product', select: 'title' } })
      .sort({ createdAt: -1 })
      .limit(8),
    Booking.aggregate([
      { $match: { owner: ownerId, status: { $in: ['confirmed', 'active', 'completed'] } } },
      {
        $group: {
          _id: '$product',
          bookingsCount: { $sum: 1 },
          revenue: { $sum: '$pricing.subtotal' }
        }
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' },
      {
        $project: {
          productId: { $toString: '$_id' },
          title: '$product.title',
          ratingAverage: '$product.ratingAverage',
          ratingCount: '$product.ratingCount',
          dailyPrice: '$product.pricing.daily',
          bookingsCount: 1,
          revenue: 1
        }
      }
    ]),
    Review.find({ owner: ownerId })
      .populate('reviewer', 'name avatarUrl')
      .populate('product', 'title')
      .sort({ createdAt: -1 })
      .limit(5)
  ]);

  const lMap = Object.fromEntries(listingCounts.map((item) => [item._id, item.count]));
  const bMap = Object.fromEntries(bookingCounts.map((item) => [item._id, item.count]));
  const totalListed = Object.values(lMap).reduce((sum, count) => sum + count, 0);

  return {
    stats: {
      totalListedProducts: totalListed,
      approvedListings: lMap.approved || 0,
      pendingListings: lMap.pending || 0,
      activeRentals: bMap.active || 0,
      pendingRequests: bMap.pending || 0,
      upcomingBookings: bMap.confirmed || 0,
      completedRentals: bMap.completed || 0,
      totalEarnings: earningsAgg[0]?.total || 0
    },
    monthlyEarnings: monthlyEarnings.map((entry) => ({
      month: `${entry._id.year}-${String(entry._id.month).padStart(2, '0')}`,
      earnings: entry.earnings,
      bookings: entry.bookings
    })),
    recentTransactions,
    productPerformance,
    recentReviews
  };
};

export const listMyTransactions = async (user, { page, limit }) => {
  const filter = { user: user._id };
  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate({ path: 'booking', select: 'startDate endDate status product', populate: { path: 'product', select: 'title' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};
