import { Booking, BLOCKING_STATUSES } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

export const hasRangeOverlap = (startA, endA, startB, endB) =>
  new Date(startA) < new Date(endB) && new Date(endA) > new Date(startB);

export const assertProductAvailable = async (product, startDate, endDate, excludeBookingId = null) => {
  if (!product || product.status !== 'approved' || !product.isActive) {
    throw ApiError.badRequest('This listing is not available for booking');
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  const blockedOverlap = (product.blockedDates || []).some((range) =>
    hasRangeOverlap(range.startDate, range.endDate, start, end)
  );
  if (blockedOverlap) {
    throw ApiError.conflict('Selected dates are blocked by the owner');
  }

  const query = {
    product: product._id,
    status: { $in: BLOCKING_STATUSES },
    startDate: { $lt: end },
    endDate: { $gt: start }
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const conflicting = await Booking.exists(query);
  if (conflicting) {
    throw ApiError.conflict('Selected dates overlap with an existing confirmed booking');
  }
};

export const getProductAvailability = async (productId) => {
  const product = await Product.findById(productId).select('blockedDates status isActive');
  if (!product || product.status !== 'approved' || !product.isActive) {
    throw ApiError.notFound('Product not found');
  }

  const now = new Date();
  const bookings = await Booking.find({
    product: product._id,
    status: { $in: BLOCKING_STATUSES },
    endDate: { $gt: now }
  })
    .select('startDate endDate status')
    .sort({ startDate: 1 });

  return {
    blockedDates: (product.blockedDates || []).map((range) => ({
      id: String(range._id),
      startDate: range.startDate,
      endDate: range.endDate,
      reason: range.reason || 'Unavailable'
    })),
    bookedRanges: bookings.map((booking) => ({
      startDate: booking.startDate,
      endDate: booking.endDate,
      status: booking.status
    }))
  };
};
