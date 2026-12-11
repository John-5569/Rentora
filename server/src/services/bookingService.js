import { Booking, BLOCKING_STATUSES } from '../models/Booking.js';
import { Product } from '../models/Product.js';
import { Notification } from '../models/Notification.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateCancellationRefund, calculateRentalQuote } from '../utils/pricing.js';
import { withProductLock } from '../utils/productLock.js';
import { assertProductAvailable, hasRangeOverlap } from './availabilityService.js';
import { refundBookingPayment } from './paymentService.js';
import { buildPagination } from './productQuery.js';

const BOOKING_POPULATE = [
  { path: 'product', select: 'title images pricing location condition securityDeposit status' },
  { path: 'customer', select: 'name avatarUrl' },
  { path: 'owner', select: 'name avatarUrl ownerVerified' }
];

const isAdmin = (user) => Boolean(user?.roles?.includes('admin'));

const populateBooking = (query) => query.populate(BOOKING_POPULATE);

const findBookingOrThrow = async (id) => {
  const booking = await Booking.findById(id);
  if (!booking) throw ApiError.notFound('Booking not found');
  return booking;
};

const assertTodayOrFuture = (startDate) => {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  if (new Date(startDate) < startOfToday) {
    throw ApiError.badRequest('Start date cannot be in the past');
  }
};

export const getRentalQuote = async ({ productId, startDate, endDate, unit }) => {
  assertTodayOrFuture(startDate);
  const product = await Product.findById(productId);
  await assertProductAvailable(product, startDate, endDate);
  const pricing = calculateRentalQuote(product, { startDate, endDate, unit });
  return { pricing, available: true };
};

export const createBooking = async (customer, input) => {
  assertTodayOrFuture(input.startDate);

  const created = await withProductLock(input.productId, async () => {
    const product = await Product.findById(input.productId);
    await assertProductAvailable(product, input.startDate, input.endDate);

    if (String(product.owner) === String(customer._id)) {
      throw ApiError.badRequest('You cannot book your own listing');
    }

    const pricing = calculateRentalQuote(product, input);

    const booking = await Booking.create({
      product: product._id,
      customer: customer._id,
      owner: product.owner,
      startDate: input.startDate,
      endDate: input.endDate,
      status: 'pending',
      pricing,
      paymentStatus: 'unpaid',
      customerNote: input.customerNote,
      statusHistory: [{ status: 'pending', by: customer._id, note: 'Booking requested' }]
    });

    await Notification.create({
      user: product.owner,
      type: 'booking_request',
      title: 'New booking request',
      message: `${customer.name} requested to rent "${product.title}".`,
      link: `/bookings/${booking._id}`
    });

    return booking;
  });

  return populateBooking(Booking.findById(created._id));
};

export const listCustomerBookings = async (customer, { status, page, limit }) => {
  const filter = { customer: customer._id };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    populateBooking(Booking.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Booking.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const listOwnerBookings = async (owner, { status, page, limit }) => {
  const filter = { owner: owner._id };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    populateBooking(Booking.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Booking.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const getBookingById = async (user, id) => {
  const booking = await populateBooking(Booking.findById(id));
  if (!booking) throw ApiError.notFound('Booking not found');

  const customerId = String(booking.customer._id || booking.customer);
  const ownerId = String(booking.owner._id || booking.owner);
  const userId = String(user._id);

  if (customerId !== userId && ownerId !== userId && !isAdmin(user)) {
    throw ApiError.forbidden('You do not have access to this booking');
  }
  return booking;
};

export const approveBooking = async (owner, id) => {
  const booking = await findBookingOrThrow(id);
  if (String(booking.owner) !== String(owner._id)) {
    throw ApiError.forbidden('Only the product owner can approve this booking');
  }
  if (booking.status !== 'pending') {
    throw ApiError.badRequest(`Cannot approve a booking in "${booking.status}" status`);
  }

  await withProductLock(booking.product, async () => {
    const product = await Product.findById(booking.product).select('status isActive blockedDates');
    await assertProductAvailable(product, booking.startDate, booking.endDate, booking._id);
    booking.status = 'approved';
    booking.statusHistory.push({ status: 'approved', by: owner._id, note: 'Approved by owner' });
    await booking.save();
  });

  await Notification.create({
    user: booking.customer,
    type: 'booking_approved',
    title: 'Booking request approved',
    message: 'Your rental request was approved. Complete payment to confirm your dates.',
    link: `/bookings/${booking._id}`
  });

  return populateBooking(Booking.findById(booking._id));
};

export const rejectBooking = async (owner, id, { reason }) => {
  const booking = await findBookingOrThrow(id);
  if (String(booking.owner) !== String(owner._id)) {
    throw ApiError.forbidden('Only the product owner can reject this booking');
  }
  if (booking.status !== 'pending') {
    throw ApiError.badRequest(`Cannot reject a booking in "${booking.status}" status`);
  }

  booking.status = 'rejected';
  booking.statusHistory.push({ status: 'rejected', by: owner._id, note: reason });
  await booking.save();

  await Notification.create({
    user: booking.customer,
    type: 'booking_rejected',
    title: 'Booking request declined',
    message: reason ? `Your booking request was declined: ${reason}` : 'Your booking request was declined.',
    link: `/bookings/${booking._id}`
  });

  return populateBooking(Booking.findById(booking._id));
};

export const handoverBooking = async (owner, id, { note }) => {
  const booking = await findBookingOrThrow(id);
  if (String(booking.owner) !== String(owner._id)) {
    throw ApiError.forbidden('Only the product owner can record handover');
  }
  if (booking.status !== 'confirmed') {
    throw ApiError.badRequest('Only confirmed bookings can be handed over');
  }

  booking.status = 'active';
  booking.handover = {
    ...(booking.handover?.toObject?.() || booking.handover || {}),
    handedOverAt: new Date(),
    handoverNote: note
  };
  booking.statusHistory.push({ status: 'active', by: owner._id, note: note || 'Product handed over to customer' });
  await booking.save();

  await Notification.create({
    user: booking.customer,
    type: 'booking_active',
    title: 'Rental is now active',
    message: 'The owner marked your item as handed over. Enjoy your rental!',
    link: `/bookings/${booking._id}`
  });

  return populateBooking(Booking.findById(booking._id));
};

export const returnBooking = async (owner, id, { note }) => {
  const booking = await findBookingOrThrow(id);
  if (String(booking.owner) !== String(owner._id)) {
    throw ApiError.forbidden('Only the product owner can mark return');
  }
  if (booking.status !== 'active') {
    throw ApiError.badRequest('Only active rentals can be marked as returned');
  }

  booking.status = 'completed';
  booking.handover = {
    ...(booking.handover?.toObject?.() || booking.handover || {}),
    returnedAt: new Date(),
    returnNote: note
  };
  booking.statusHistory.push({ status: 'completed', by: owner._id, note: note || 'Product returned' });
  await booking.save();

  if (booking.pricing.securityDeposit > 0 && booking.paymentStatus === 'paid') {
    await Transaction.create({
      user: booking.customer,
      booking: booking._id,
      type: 'deposit_release',
      direction: 'credit',
      amount: booking.pricing.securityDeposit,
      currency: booking.pricing.currency,
      description: 'Security deposit released upon safe return'
    });
  }

  await Notification.create({
    user: booking.customer,
    type: 'booking_completed',
    title: 'Rental completed',
    message: 'Your rental is complete! Share a review of your experience.',
    link: `/bookings/${booking._id}`
  });

  return populateBooking(Booking.findById(booking._id));
};

export const cancelBooking = async (user, id, { reason }) => {
  const booking = await findBookingOrThrow(id);
  const isCustomer = String(booking.customer) === String(user._id);
  const isOwner = String(booking.owner) === String(user._id);

  if (!isCustomer && !isOwner && !isAdmin(user)) {
    throw ApiError.forbidden('You do not have permission to cancel this booking');
  }

  if (!['pending', 'approved', 'payment_pending', 'confirmed'].includes(booking.status)) {
    throw ApiError.badRequest(`Booking in "${booking.status}" status cannot be cancelled`);
  }

  const refundAmount = calculateCancellationRefund(booking, user._id);
  if (refundAmount > 0) {
    await refundBookingPayment(booking, refundAmount, user, reason || 'Booking cancelled');
  }

  booking.status = 'cancelled';
  booking.cancellation = {
    cancelledBy: user._id,
    reason: reason || 'Cancelled by user',
    cancelledAt: new Date(),
    refundAmount
  };
  booking.statusHistory.push({
    status: 'cancelled',
    by: user._id,
    note: reason || 'Cancelled'
  });
  await booking.save();

  const recipient = isCustomer ? booking.owner : booking.customer;
  await Notification.create({
    user: recipient,
    type: 'booking_cancelled',
    title: 'Booking cancelled',
    message: reason ? `Booking #${String(booking._id).slice(-6)} was cancelled: ${reason}` : `Booking #${String(booking._id).slice(-6)} was cancelled.`,
    link: `/bookings/${booking._id}`
  });

  return populateBooking(Booking.findById(booking._id));
};

export const addBlockedDates = async (user, productId, { startDate, endDate, reason }) =>
  withProductLock(productId, async () => {
    const product = await Product.findById(productId);
    if (!product) throw ApiError.notFound('Product not found');
    if (String(product.owner) !== String(user._id) && !isAdmin(user)) {
      throw ApiError.forbidden('You can only manage availability for your own listings');
    }

    const conflicting = await Booking.exists({
      product: product._id,
      status: { $in: BLOCKING_STATUSES },
      startDate: { $lt: new Date(endDate) },
      endDate: { $gt: new Date(startDate) }
    });
    if (conflicting) {
      throw ApiError.conflict('Cannot block dates that overlap with a confirmed or active booking');
    }

    const duplicate = (product.blockedDates || []).some((range) =>
      hasRangeOverlap(range.startDate, range.endDate, startDate, endDate)
    );
    if (duplicate) {
      throw ApiError.conflict('These dates overlap with an existing blocked range');
    }

    product.blockedDates.push({ startDate, endDate, reason });
    await product.save();
    return product.blockedDates.map((range) => ({
      id: String(range._id),
      startDate: range.startDate,
      endDate: range.endDate,
      reason: range.reason
    }));
  });

export const removeBlockedDates = async (user, productId, blockId) => {
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');
  if (String(product.owner) !== String(user._id) && !isAdmin(user)) {
    throw ApiError.forbidden('You can only manage availability for your own listings');
  }

  const index = product.blockedDates.findIndex((range) => String(range._id) === String(blockId));
  if (index === -1) throw ApiError.notFound('Blocked date range not found');
  product.blockedDates.splice(index, 1);
  await product.save();
  return product.blockedDates.map((range) => ({
    id: String(range._id),
    startDate: range.startDate,
    endDate: range.endDate,
    reason: range.reason
  }));
};
