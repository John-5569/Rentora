import { z } from 'zod';
import { objectId } from './commonValidators.js';

export const createReviewSchema = z.object({
  bookingId: objectId,
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional()
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});
