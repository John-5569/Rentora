import { z } from 'zod';

const specFieldSchema = z
  .object({
    key: z.string().trim().regex(/^[A-Za-z0-9_ -]{1,40}$/, 'Invalid key'),
    label: z.string().trim().min(1).max(60),
    type: z.enum(['text', 'number', 'select', 'boolean']).default('text'),
    options: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    required: z.boolean().default(false)
  })
  .refine((field) => field.type !== 'select' || field.options.length > 0, {
    message: 'Select fields need at least one option',
    path: ['options']
  });

const base = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(40).optional(),
  imageUrl: z.string().url().optional(),
  subcategories: z.array(z.string().trim().min(1).max(60)).max(40).default([]),
  specFields: z.array(specFieldSchema).max(20).default([]),
  supportsHourly: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true)
});

export const createCategorySchema = base;
export const updateCategorySchema = base.partial().strict();
