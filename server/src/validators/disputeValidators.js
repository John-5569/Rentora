import { z } from 'zod';
import { objectId } from './commonValidators.js';

export const createDisputeSchema = z.object({
  bookingId: objectId,
  reason: z.enum(['damage', 'not_returned', 'not_as_described', 'late_return', 'payment', 'other']),
  description: z.string().trim().min(10).max(2000)
});

export const createReportSchema = z.object({
  reason: z.enum(['prohibited', 'misleading', 'damaged', 'spam', 'pricing', 'other']),
  description: z.string().trim().min(10).max(1000)
});
