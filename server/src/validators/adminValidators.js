import { z } from 'zod';
import { BOOKING_STATUSES } from '../models/Booking.js';

export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  role: z.enum(['customer', 'owner', 'admin']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15)
});

export const updateUserStatusSchema = z
  .object({
    status: z.enum(['active', 'suspended']),
    reason: z.string().trim().min(3).max(500).optional()
  })
  .refine((value) => value.status === 'active' || value.reason, {
    message: 'A reason is required when suspending an account',
    path: ['reason']
  });

export const verifyOwnerSchema = z.object({
  verified: z.boolean()
});

export const adminBookingsQuerySchema = z.object({
  status: z.enum(BOOKING_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15)
});

export const adminDisputesQuerySchema = z.object({
  status: z.enum(['open', 'under_review', 'resolved', 'dismissed']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15)
});

export const resolveDisputeSchema = z
  .object({
    status: z.enum(['under_review', 'resolved', 'dismissed']),
    resolution: z.string().trim().min(3).max(1000).optional(),
    refundAmount: z.coerce.number().min(0).optional()
  })
  .refine((value) => value.status === 'under_review' || value.resolution, {
    message: 'A resolution note is required when resolving or dismissing a dispute',
    path: ['resolution']
  });

export const adminReportsQuerySchema = z.object({
  status: z.enum(['open', 'reviewed', 'dismissed', 'action_taken']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15)
});

export const reviewReportSchema = z.object({
  status: z.enum(['reviewed', 'dismissed', 'action_taken']),
  resolutionNote: z.string().trim().min(3).max(500).optional(),
  suspendProduct: z.boolean().default(false)
});
