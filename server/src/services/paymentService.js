import crypto from 'crypto';
import { env } from '../config/env.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Product } from '../models/Product.js';
import { Transaction } from '../models/Transaction.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { roundMoney } from '../utils/pricing.js';
import { withProductLock } from '../utils/productLock.js';
import { assertProductAvailable } from './availabilityService.js';
import { buildPagination } from './productQuery.js';
import {
  createStripePaymentIntent,
  createStripeRefund,
  isStripeConfigured,
  retrieveStripePaymentIntent,
  verifyStripeWebhookEvent
} from '../integrations/stripe.js';

export const getPaymentConfig = () => ({
  mode: env.PAYMENT_MODE,
  isMockMode: env.PAYMENT_MODE === 'mock' && env.NODE_ENV !== 'production',
  stripeConfigured: isStripeConfigured()
});

const createLedgerEntries = async (booking, payment) => {
  const existing = await Transaction.exists({ booking: booking._id, payment: payment._id, type: 'rental_payment' });
  if (existing) return;

  const entries = [
    {
      user: booking.customer,
      booking: booking._id,
      payment: payment._id,
      type: 'rental_payment',
      direction: 'debit',
      amount: booking.pricing.total,
      currency: booking.pricing.currency,
      description: 'Rental payment completed'
    },
    {
      user: booking.owner,
      booking: booking._id,
      payment: payment._id,
      type: 'owner_earning',
      direction: 'credit',
      amount: booking.pricing.subtotal,
      currency: booking.pricing.currency,
      description: 'Rental earnings credited for booking'
    },
    {
      user: booking.owner,
      booking: booking._id,
      payment: payment._id,
      type: 'platform_fee',
      direction: 'debit',
      amount: booking.pricing.serviceFee,
      currency: booking.pricing.currency,
      description: 'Platform service fee'
    }
  ];

  if (booking.pricing.securityDeposit > 0) {
    entries.push({
      user: booking.customer,
      booking: booking._id,
      payment: payment._id,
      type: 'deposit_hold',
      direction: 'debit',
      amount: booking.pricing.securityDeposit,
      currency: booking.pricing.currency,
      description: 'Refundable security deposit hold'
    });
  }

  await Transaction.insertMany(entries);
};

export const createPaymentIntent = async (customer, { bookingId }) => {
  const booking = await Booking.findById(bookingId).populate('product', 'title status isActive blockedDates');
  if (!booking) throw ApiError.notFound('Booking not found');
  if (String(booking.customer) !== String(customer._id)) {
    throw ApiError.forbidden('You can only pay for your own bookings');
  }
  if (!['approved', 'payment_pending'].includes(booking.status)) {
    throw ApiError.badRequest(`Booking cannot be paid while in "${booking.status}" status`);
  }
  if (booking.paymentStatus === 'paid') {
    throw ApiError.conflict('This booking has already been paid');
  }

  await assertProductAvailable(booking.product, booking.startDate, booking.endDate, booking._id);

  let payment = await Payment.findOne({
    booking: booking._id,
    provider: env.PAYMENT_MODE,
    status: { $in: ['requires_payment', 'processing'] }
  });

  if (payment) {
    let clientSecret;
    if (payment.provider === 'mock') {
      clientSecret = `mock_secret_${payment.providerPaymentId}`;
    } else if (payment.provider === 'stripe' && payment.providerPaymentId) {
      const intent = await retrieveStripePaymentIntent(payment.providerPaymentId);
      clientSecret = intent.client_secret;
    }
    return {
      payment,
      clientSecret,
      mode: payment.provider,
      isMockMode: payment.provider === 'mock'
    };
  }

  let provider = env.PAYMENT_MODE;
  let providerPaymentId;
  let clientSecret;

  if (provider === 'stripe') {
    if (!isStripeConfigured()) {
      throw new ApiError(503, 'Stripe credentials are not configured');
    }
    const intent = await createStripePaymentIntent({
      amount: booking.pricing.total,
      currency: booking.pricing.currency,
      metadata: {
        bookingId: String(booking._id),
        customerId: String(customer._id)
      },
      idempotencyKey: `booking_${booking._id}_${booking.updatedAt.getTime()}`
    });
    providerPaymentId = intent.id;
    clientSecret = intent.client_secret;
  } else {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(503, 'Mock payment mode is disabled in production');
    }
    provider = 'mock';
    providerPaymentId = `mock_pi_${crypto.randomBytes(12).toString('hex')}`;
    clientSecret = `mock_secret_${providerPaymentId}`;
  }

  payment = await Payment.create({
    booking: booking._id,
    customer: customer._id,
    amount: booking.pricing.total,
    currency: booking.pricing.currency,
    provider,
    providerPaymentId,
    status: 'requires_payment'
  });

  if (booking.status === 'approved') {
    booking.status = 'payment_pending';
    booking.statusHistory.push({
      status: 'payment_pending',
      by: customer._id,
      note: 'Payment initiated'
    });
    await booking.save();
  }

  return {
    payment,
    clientSecret,
    mode: provider,
    isMockMode: provider === 'mock'
  };
};

export const finalizeSuccessfulPayment = async ({ payment, eventId }) => {
  const booking = await Booking.findById(payment.booking).select('product');
  if (!booking) throw ApiError.notFound('Booking not found for payment');

  return withProductLock(booking.product, async () => {
    const [freshPayment, freshBooking] = await Promise.all([
      Payment.findById(payment._id),
      Booking.findById(booking._id)
    ]);

    if (eventId && freshPayment.processedEventIds.includes(eventId)) {
      return { payment: freshPayment, booking: freshBooking, alreadyProcessed: true };
    }
    if (freshPayment.status === 'succeeded' && freshBooking.paymentStatus === 'paid') {
      if (eventId) {
        freshPayment.processedEventIds.push(eventId);
        await freshPayment.save();
      }
      return { payment: freshPayment, booking: freshBooking, alreadyProcessed: true };
    }

    if (!['approved', 'payment_pending'].includes(freshBooking.status)) {
      if (freshPayment.provider === 'stripe' && freshPayment.providerPaymentId) {
        await createStripeRefund({
          paymentIntentId: freshPayment.providerPaymentId,
          amount: freshPayment.amount,
          reason: `Booking is in ${freshBooking.status} status`
        });
        freshPayment.status = 'refunded';
        freshPayment.refundedAmount = freshPayment.amount;
      } else {
        freshPayment.status = 'failed';
      }
      freshPayment.failureReason = `Booking cannot be confirmed from "${freshBooking.status}" status`;
      if (eventId) freshPayment.processedEventIds.push(eventId);
      await freshPayment.save();
      throw ApiError.conflict(`Cannot confirm payment because booking is "${freshBooking.status}"`);
    }

    const product = await Product.findById(freshBooking.product).select('status isActive blockedDates');
    try {
      await assertProductAvailable(product, freshBooking.startDate, freshBooking.endDate, freshBooking._id);
    } catch (error) {
      if (freshPayment.provider === 'stripe' && freshPayment.providerPaymentId) {
        await createStripeRefund({
          paymentIntentId: freshPayment.providerPaymentId,
          amount: freshPayment.amount,
          reason: 'Dates no longer available'
        });
        freshPayment.status = 'refunded';
        freshPayment.refundedAmount = freshPayment.amount;
        freshBooking.paymentStatus = 'refunded';
      } else {
        freshPayment.status = 'failed';
        freshBooking.paymentStatus = 'failed';
      }
      freshPayment.failureReason = error.message;
      if (eventId) freshPayment.processedEventIds.push(eventId);
      await freshPayment.save();
      await freshBooking.save();

      await Notification.create({
        user: freshBooking.customer,
        type: 'payment_conflict',
        title: 'Booking dates became unavailable',
        message: 'Another confirmed booking took these dates before payment completed.',
        link: `/bookings/${freshBooking._id}`
      });
      throw error;
    }

    freshPayment.status = 'succeeded';
    if (eventId) freshPayment.processedEventIds.push(eventId);
    await freshPayment.save();

    freshBooking.status = 'confirmed';
    freshBooking.paymentStatus = 'paid';
    freshBooking.statusHistory.push({
      status: 'confirmed',
      by: freshBooking.customer,
      note: freshPayment.provider === 'mock' ? 'Confirmed via development mock payment' : 'Payment confirmed via Stripe'
    });
    await freshBooking.save();

    await createLedgerEntries(freshBooking, freshPayment);

    await Notification.insertMany([
      {
        user: freshBooking.owner,
        type: 'booking_confirmed',
        title: 'Booking confirmed and paid',
        message: `Payment received for booking #${String(freshBooking._id).slice(-6)}. Prepare the item for handover.`,
        link: `/bookings/${freshBooking._id}`
      },
      {
        user: freshBooking.customer,
        type: 'booking_confirmed',
        title: 'Rental confirmed',
        message: `Your rental booking #${String(freshBooking._id).slice(-6)} is confirmed.`,
        link: `/bookings/${freshBooking._id}`
      }
    ]);

    return { payment: freshPayment, booking: freshBooking, alreadyProcessed: false };
  });
};

export const confirmMockPayment = async (customer, { paymentId, bookingId }) => {
  if (env.NODE_ENV === 'production' || env.PAYMENT_MODE !== 'mock') {
    throw ApiError.forbidden('Development mock payment confirmation is disabled');
  }

  const filter = paymentId
    ? { _id: paymentId }
    : { booking: bookingId, status: { $in: ['requires_payment', 'processing'] } };
  const payment = await Payment.findOne(filter).sort({ createdAt: -1 });
  if (!payment) throw ApiError.notFound('Payment record not found');
  if (payment.provider !== 'mock') {
    throw ApiError.badRequest('Only mock payments can be confirmed via this endpoint');
  }
  if (String(payment.customer) !== String(customer._id)) {
    throw ApiError.forbidden('You can only confirm your own payments');
  }

  return finalizeSuccessfulPayment({
    payment,
    eventId: `mock_confirm_${payment._id}`
  });
};

export const handleStripeWebhook = async (rawBody, signature) => {
  const event = verifyStripeWebhookEvent(rawBody, signature);
  const object = event.data?.object;

  if (event.type === 'payment_intent.succeeded') {
    const payment = await Payment.findOne({ providerPaymentId: object.id });
    if (!payment) return { handled: false, reason: 'Payment not found' };
    await finalizeSuccessfulPayment({ payment, eventId: event.id });
    return { handled: true, eventId: event.id };
  }

  if (event.type === 'payment_intent.payment_failed') {
    const payment = await Payment.findOne({ providerPaymentId: object.id });
    if (!payment) return { handled: false, reason: 'Payment not found' };
    if (payment.processedEventIds.includes(event.id)) {
      return { handled: true, alreadyProcessed: true };
    }
    payment.status = 'failed';
    payment.failureReason = object.last_payment_error?.message || 'Payment failed';
    payment.processedEventIds.push(event.id);
    await payment.save();
    await Booking.updateOne({ _id: payment.booking }, { paymentStatus: 'failed' });
    return { handled: true, eventId: event.id };
  }

  if (event.type === 'charge.refunded') {
    const payment = await Payment.findOne({ providerPaymentId: object.payment_intent });
    if (!payment) return { handled: false, reason: 'Payment not found' };
    if (payment.processedEventIds.includes(event.id)) {
      return { handled: true, alreadyProcessed: true };
    }
    const refunded = roundMoney((object.amount_refunded || 0) / 100);
    payment.refundedAmount = refunded;
    payment.status = refunded >= payment.amount ? 'refunded' : 'partially_refunded';
    payment.processedEventIds.push(event.id);
    await payment.save();
    await Booking.updateOne(
      { _id: payment.booking },
      { paymentStatus: refunded >= payment.amount ? 'refunded' : 'partially_refunded' }
    );
    return { handled: true, eventId: event.id };
  }

  return { handled: false, reason: `Ignored event ${event.type}` };
};

export const refundBookingPayment = async (booking, requestedAmount, actor, reason) => {
  const payment = await Payment.findOne({
    booking: booking._id,
    status: { $in: ['succeeded', 'partially_refunded'] }
  });
  if (!payment) return null;

  const remaining = roundMoney(payment.amount - payment.refundedAmount);
  const refundAmount = roundMoney(Math.min(requestedAmount ?? remaining, remaining));
  if (refundAmount <= 0) return payment;

  if (payment.provider === 'stripe' && payment.providerPaymentId) {
    await createStripeRefund({
      paymentIntentId: payment.providerPaymentId,
      amount: refundAmount,
      reason
    });
  }

  payment.refundedAmount = roundMoney(payment.refundedAmount + refundAmount);
  payment.status = payment.refundedAmount >= payment.amount ? 'refunded' : 'partially_refunded';
  await payment.save();

  booking.paymentStatus = payment.status;
  await booking.save();

  await Transaction.create({
    user: booking.customer,
    booking: booking._id,
    payment: payment._id,
    type: 'refund',
    direction: 'credit',
    amount: refundAmount,
    currency: payment.currency,
    description: reason ? `Refund: ${reason}` : 'Booking refund processed'
  });

  await Notification.create({
    user: booking.customer,
    type: 'payment_refunded',
    title: 'Refund processed',
    message: `A refund of ${payment.currency} ${refundAmount} has been issued for booking #${String(booking._id).slice(-6)}.`,
    link: `/bookings/${booking._id}`
  });

  return payment;
};

export const refundPaymentById = async (actor, paymentId, { amount, reason }) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) throw ApiError.notFound('Payment not found');
  const booking = await Booking.findById(payment.booking);
  if (!booking) throw ApiError.notFound('Booking not found');
  return refundBookingPayment(booking, amount, actor, reason);
};

export const listCustomerPayments = async (customer, { page, limit }) => {
  const filter = { customer: customer._id };
  const [items, total] = await Promise.all([
    Payment.find(filter)
      .populate({
        path: 'booking',
        select: 'startDate endDate status pricing product',
        populate: { path: 'product', select: 'title images' }
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Payment.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};
