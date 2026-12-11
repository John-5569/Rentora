import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Booking } from '../models/Booking.js';
import { Dispute } from '../models/Dispute.js';
import { Report } from '../models/Report.js';
import { Transaction } from '../models/Transaction.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { buildPagination } from './productQuery.js';
import { refundBookingPayment } from './paymentService.js';

export const getPlatformStats = async () => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);
  sixMonthsAgo.setUTCDate(1);
  sixMonthsAgo.setUTCHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalOwners,
    totalCustomers,
    suspendedUsers,
    productCounts,
    bookingCounts,
    revenueAgg,
    monthlySeries,
    openDisputes,
    openReports,
    recentActivity
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ roles: 'owner' }),
    User.countDocuments({ roles: 'customer' }),
    User.countDocuments({ status: 'suspended' }),
    Product.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Transaction.aggregate([
      { $match: { type: { $in: ['platform_fee', 'rental_payment', 'refund'] } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } }
    ]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          bookings: { $sum: 1 },
          volume: { $sum: '$pricing.total' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]),
    Dispute.countDocuments({ status: { $in: ['open', 'under_review'] } }),
    Report.countDocuments({ status: 'open' }),
    AuditLog.find({}).populate('actor', 'name email').sort({ createdAt: -1 }).limit(12)
  ]);

  const pMap = Object.fromEntries(productCounts.map((item) => [item._id, item.count]));
  const bMap = Object.fromEntries(bookingCounts.map((item) => [item._id, item.count]));
  const rMap = Object.fromEntries(revenueAgg.map((item) => [item._id, item.total]));

  const totalProducts = Object.values(pMap).reduce((sum, count) => sum + count, 0);
  const totalBookings = Object.values(bMap).reduce((sum, count) => sum + count, 0);

  return {
    users: {
      total: totalUsers,
      owners: totalOwners,
      customers: totalCustomers,
      suspended: suspendedUsers
    },
    products: {
      total: totalProducts,
      pending: pMap.pending || 0,
      approved: pMap.approved || 0,
      rejected: pMap.rejected || 0,
      suspended: pMap.suspended || 0
    },
    bookings: {
      total: totalBookings,
      pending: bMap.pending || 0,
      confirmed: bMap.confirmed || 0,
      active: bMap.active || 0,
      completed: bMap.completed || 0,
      disputed: bMap.disputed || 0
    },
    revenue: {
      platformRevenue: rMap.platform_fee || 0,
      grossVolume: rMap.rental_payment || 0,
      totalRefunds: rMap.refund || 0
    },
    moderation: {
      pendingProducts: pMap.pending || 0,
      openDisputes,
      openReports
    },
    monthlySeries: monthlySeries.map((item) => ({
      month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
      bookings: item.bookings,
      volume: item.volume
    })),
    recentActivity
  };
};

export const listUsers = async ({ q, role, status, page, limit }) => {
  const filter = {};
  if (role) filter.roles = role;
  if (status) filter.status = status;
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const updateUserStatus = async (admin, userId, { status, reason }) => {
  if (String(admin._id) === String(userId)) {
    throw ApiError.badRequest('You cannot suspend or alter your own admin account status');
  }
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  if (user.roles.includes('admin') && status === 'suspended') {
    throw ApiError.forbidden('Admin accounts cannot be suspended via this endpoint');
  }

  user.status = status;
  user.suspensionReason = status === 'suspended' ? reason : undefined;
  await user.save();

  await AuditLog.create({
    actor: admin._id,
    action: `user_${status}`,
    entityType: 'User',
    entityId: user._id,
    metadata: { reason }
  });

  await Notification.create({
    user: user._id,
    type: 'account_status',
    title: status === 'suspended' ? 'Account suspended' : 'Account reactivated',
    message: status === 'suspended' ? `Your account was suspended: ${reason}` : 'Your account has been reactivated.'
  });

  return user;
};

export const verifyOwner = async (admin, userId, { verified }) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  if (!user.roles.includes('owner')) {
    throw ApiError.badRequest('User does not have the owner role');
  }

  user.ownerVerified = verified;
  await user.save();

  await AuditLog.create({
    actor: admin._id,
    action: verified ? 'owner_verified' : 'owner_unverified',
    entityType: 'User',
    entityId: user._id
  });

  await Notification.create({
    user: user._id,
    type: 'owner_verification',
    title: verified ? 'Owner verification approved' : 'Owner verification removed',
    message: verified
      ? 'Your owner profile now displays the verified badge.'
      : 'Your owner verification badge was removed.'
  });

  return user;
};

export const listAllBookings = async ({ status, page, limit }) => {
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('product', 'title pricing')
      .populate('customer', 'name email')
      .populate('owner', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const listDisputes = async ({ status, page, limit }) => {
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    Dispute.find(filter)
      .populate({ path: 'booking', select: 'startDate endDate status pricing paymentStatus product', populate: { path: 'product', select: 'title' } })
      .populate('raisedBy', 'name email')
      .populate('against', 'name email')
      .populate('resolvedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Dispute.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const resolveDispute = async (admin, id, { status, resolution, refundAmount }) => {
  const dispute = await Dispute.findById(id);
  if (!dispute) throw ApiError.notFound('Dispute not found');

  dispute.status = status;
  if (resolution) dispute.resolution = resolution;
  if (status === 'resolved' || status === 'dismissed') {
    dispute.resolvedBy = admin._id;
    dispute.resolvedAt = new Date();
  }
  await dispute.save();

  const booking = await Booking.findById(dispute.booking);
  if (booking && (status === 'resolved' || status === 'dismissed')) {
    if (refundAmount && refundAmount > 0 && ['paid', 'partially_refunded'].includes(booking.paymentStatus)) {
      await refundBookingPayment(booking, refundAmount, admin, resolution || 'Dispute resolution');
    }
    if (booking.status === 'disputed') {
      booking.status = booking.handover?.returnedAt ? 'completed' : 'cancelled';
      booking.statusHistory.push({
        status: booking.status,
        by: admin._id,
        note: `Dispute ${status}: ${resolution}`
      });
      await booking.save();
    }
  }

  await AuditLog.create({
    actor: admin._id,
    action: `dispute_${status}`,
    entityType: 'Dispute',
    entityId: dispute._id,
    metadata: { resolution, refundAmount }
  });

  await Notification.insertMany([
    {
      user: dispute.raisedBy,
      type: 'dispute_update',
      title: `Dispute ${status.replace('_', ' ')}`,
      message: resolution || `Your dispute status is now ${status.replace('_', ' ')}.`,
      link: `/bookings/${dispute.booking}`
    },
    {
      user: dispute.against,
      type: 'dispute_update',
      title: `Dispute ${status.replace('_', ' ')}`,
      message: resolution || `A dispute on your booking is now ${status.replace('_', ' ')}.`,
      link: `/bookings/${dispute.booking}`
    }
  ]);

  return Dispute.findById(dispute._id)
    .populate({ path: 'booking', select: 'startDate endDate status pricing paymentStatus product', populate: { path: 'product', select: 'title' } })
    .populate('raisedBy', 'name email')
    .populate('against', 'name email');
};

export const listReports = async ({ status, page, limit }) => {
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    Report.find(filter)
      .populate('product', 'title status owner reportCount')
      .populate('reporter', 'name email')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Report.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const reviewReport = async (admin, id, { status, resolutionNote, suspendProduct }) => {
  const report = await Report.findById(id);
  if (!report) throw ApiError.notFound('Report not found');

  report.status = status;
  report.reviewedBy = admin._id;
  report.reviewedAt = new Date();
  if (resolutionNote) report.resolutionNote = resolutionNote;
  await report.save();

  if (suspendProduct) {
    const product = await Product.findById(report.product);
    if (product) {
      product.status = 'suspended';
      await product.save();
      await Notification.create({
        user: product.owner,
        type: 'listing_moderation',
        title: 'Your listing was suspended',
        message: resolutionNote || `"${product.title}" was suspended after a report review.`,
        link: `/owner/listings`
      });
    }
  }

  await AuditLog.create({
    actor: admin._id,
    action: `report_${status}`,
    entityType: 'Report',
    entityId: report._id,
    metadata: { resolutionNote, suspendProduct }
  });

  return Report.findById(report._id)
    .populate('product', 'title status owner reportCount')
    .populate('reporter', 'name email');
};
