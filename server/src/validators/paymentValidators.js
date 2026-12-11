import { z } from 'zod';
import { objectId } from './commonValidators.js';

export const createPaymentIntentSchema = z.object({
  bookingId: objectId
});

export const confirmMockPaymentSchema = z.object({
  paymentId: objectId.optional(),
  bookingId: objectId.optional()
}).refine((value) => Boolean(value.paymentId || value.bookingId), {
  message: 'Provide paymentId or bookingId',
  path: ['paymentId']
});

export const refundPaymentSchema = z.object({
  amount: z.coerce.number().positive().optional(),
  reason: z.string().trim().max(500).optional()
});

export const listPaymentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});
