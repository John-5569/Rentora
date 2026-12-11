import { ApiError } from './ApiError.js';

const SERVICE_FEE_RATE = 0.05;

const UNIT_MS = {
  hour: 60 * 60 * 1000,
  day: 24 * 60 * 60 * 1000,
  week: 7 * 24 * 60 * 60 * 1000,
  month: 30 * 24 * 60 * 60 * 1000
};

const PRICE_FIELD = {
  hour: 'hourly',
  day: 'daily',
  week: 'weekly',
  month: 'monthly'
};

export const roundMoney = (value) => Math.round(value * 100) / 100;

export const calculateRentalQuote = (product, { startDate, endDate, unit = 'day' }) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw ApiError.badRequest('End date must be after start date');
  }

  const priceKey = PRICE_FIELD[unit];
  if (!priceKey) {
    throw ApiError.badRequest('Unsupported rental unit');
  }

  const rate = product.pricing?.[priceKey];
  if (!rate || rate <= 0) {
    throw ApiError.badRequest(`${unit} pricing is not offered for this listing`);
  }

  const diffMs = end.getTime() - start.getTime();
  if (unit === 'week' && diffMs < UNIT_MS.week) {
    throw ApiError.badRequest('Weekly rentals require at least 7 days');
  }
  if (unit === 'month' && diffMs < 28 * UNIT_MS.day) {
    throw ApiError.badRequest('Monthly rentals require at least 28 days');
  }

  const units = Math.max(1, Math.ceil(diffMs / UNIT_MS[unit]));
  const subtotal = roundMoney(units * rate);
  const securityDeposit = roundMoney(product.securityDeposit || 0);
  const serviceFee = roundMoney(subtotal * SERVICE_FEE_RATE);
  const total = roundMoney(subtotal + securityDeposit + serviceFee);

  return {
    unit,
    units,
    rate,
    subtotal,
    securityDeposit,
    serviceFee,
    total,
    currency: product.pricing?.currency || 'INR'
  };
};

export const calculateCancellationRefund = (booking, cancelledByUserId) => {
  if (booking.paymentStatus !== 'paid') return 0;
  const total = booking.pricing.total;
  if (String(cancelledByUserId) !== String(booking.customer._id || booking.customer)) {
    return total;
  }
  const hoursBeforeStart = (new Date(booking.startDate).getTime() - Date.now()) / UNIT_MS.hour;
  if (hoursBeforeStart >= 48) return total;
  if (hoursBeforeStart >= 24) {
    return roundMoney(booking.pricing.subtotal * 0.5 + booking.pricing.securityDeposit);
  }
  return roundMoney(booking.pricing.securityDeposit);
};
