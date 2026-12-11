import { z } from 'zod';
import { objectId } from './commonValidators.js';
import { BOOKING_STATUSES } from '../models/Booking.js';

const dateRangeFields = {
  startDate: z.coerce.date(),
  endDate: z.coerce.date()
};

const validateDateRange = (schema) =>
  schema.refine((value) => value.endDate > value.startDate, {
    message: 'endDate must be after startDate',
    path: ['endDate']
  });

export const quoteSchema = validateDateRange(
  z.object({
    productId: objectId,
    ...dateRangeFields,
    unit: z.enum(['hour', 'day', 'week', 'month']).default('day')
  })
);

export const createBookingSchema = validateDateRange(
  z.object({
    productId: objectId,
    ...dateRangeFields,
    unit: z.enum(['hour', 'day', 'week', 'month']).default('day'),
    customerNote: z.string().trim().max(500).optional()
  })
);

export const listBookingsSchema = z.object({
  status: z.enum(BOOKING_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});

export const rejectBookingSchema = z.object({
  reason: z.string().trim().min(3).max(500)
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500).optional()
});

export const handoverBookingSchema = z.object({
  note: z.string().trim().max(500).optional()
});

export const blockedDatesSchema = validateDateRange(
  z.object({
    ...dateRangeFields,
    reason: z.string().trim().max(200).optional()
  })
);
