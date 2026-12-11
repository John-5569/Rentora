import { z } from 'zod';
import { objectId } from './commonValidators.js';

export const startConversationSchema = z.object({
  recipientId: objectId,
  productId: objectId.optional(),
  initialMessage: z.string().trim().min(1).max(2000).optional()
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000)
});

export const messagePaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});
