import { Booking } from '../models/Booking.js';
import { Dispute } from '../models/Dispute.js';
import { Product } from '../models/Product.js';
import { Report } from '../models/Report.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPagination } from './productQuery.js';

const DISPUTE_POPULATE = [
  { path: 'booking', select: 'startDate endDate status pricing paymentStatus product', populate: { path: 'product', select: 'title' } },
  { path: 'raisedBy', select: 'name email' },
  { path: 'against', select: 'name email' }
];

export const createDispute = async (user, { bookingId, reason, description }) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw ApiError.notFound('Booking not found');

  const isCustomer = String(booking.customer) === String(user._id);
  const isOwner = String(booking.owner) === String(user._id);
  if (!isCustomer && !isOwner) {
    throw ApiError.forbidden('Only booking participants can open a dispute');
  }

  if (!['confirmed', 'active', 'completed'].includes(booking.status)) {
    throw ApiError.badRequest('Disputes can only be opened for confirmed, active, or completed bookings');
  }

  const existing = await Dispute.exists({
    booking: booking._id,
    raisedBy: user._id,
    status: { $in: ['open', 'under_review'] }
  });
  if (existing) {
    throw ApiError.conflict('You already have an open dispute for this booking');
  }

  const against = isCustomer ? booking.owner : booking.customer;
  const dispute = await Dispute.create({
    booking: booking._id,
    raisedBy: user._id,
    against,
    reason,
    description
  });

  booking.status = 'disputed';
  booking.statusHistory.push({
    status: 'disputed',
    by: user._id,
    note: `Dispute opened: ${reason}`
  });
  await booking.save();

  await Notification.create({
    user: against,
    type: 'dispute_opened',
    title: 'A dispute was opened on your booking',
    message: `${user.name} raised a ${reason.replace('_', ' ')} dispute for booking #${String(booking._id).slice(-6)}.`,
    link: `/bookings/${booking._id}`
  });

  return Dispute.findById(dispute._id).populate(DISPUTE_POPULATE);
};

export const listMyDisputes = async (user, { page, limit }) => {
  const filter = { $or: [{ raisedBy: user._id }, { against: user._id }] };
  const [items, total] = await Promise.all([
    Dispute.find(filter).populate(DISPUTE_POPULATE).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Dispute.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const createReport = async (user, productId, { reason, description }) => {
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');
  if (String(product.owner) === String(user._id)) {
    throw ApiError.badRequest('You cannot report your own listing');
  }

  const existing = await Report.exists({ product: product._id, reporter: user._id, status: 'open' });
  if (existing) {
    throw ApiError.conflict('You have already submitted an open report for this listing');
  }

  const report = await Report.create({
    product: product._id,
    reporter: user._id,
    reason,
    description
  });

  await Product.updateOne({ _id: product._id }, { $inc: { reportCount: 1 } });
  return report;
};
