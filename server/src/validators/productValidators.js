import { z } from 'zod';
import { objectId } from './commonValidators.js';

const price = z.number().positive().max(10000000);

const pricingSchema = z.object({
  hourly: price.optional(),
  daily: price,
  weekly: price.optional(),
  monthly: price.optional()
});

const locationSchema = z
  .object({
    address: z.string().trim().max(200).optional(),
    city: z.string().trim().min(1).max(80),
    state: z.string().trim().max(80).optional(),
    country: z.string().trim().max(80).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional()
  })
  .refine((value) => (value.latitude === undefined) === (value.longitude === undefined), {
    message: 'Provide both latitude and longitude',
    path: ['latitude']
  });

export const createProductSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(4000),
  categoryId: objectId,
  subcategory: z.string().trim().max(60).optional(),
  brand: z.string().trim().max(60).optional(),
  model: z.string().trim().max(60).optional(),
  condition: z.enum(['new', 'like_new', 'good', 'fair']).default('good'),
  pricing: pricingSchema,
  securityDeposit: z.number().min(0).max(10000000).default(0),
  location: locationSchema,
  specifications: z.record(z.union([z.string(), z.number(), z.boolean()])).default({})
});

export const updateProductSchema = createProductSchema
  .partial()
  .extend({ isActive: z.boolean().optional() })
  .strict();

const optionalNumber = (schema) => z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

export const searchProductsSchema = z
  .object({
    q: z.string().trim().min(1).max(100).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    minPrice: optionalNumber(z.coerce.number().min(0)),
    maxPrice: optionalNumber(z.coerce.number().min(0)),
    rentalUnit: z.enum(['hourly', 'daily', 'weekly', 'monthly']).optional(),
    condition: z.enum(['new', 'like_new', 'good', 'fair']).optional(),
    city: z.string().trim().min(1).max(80).optional(),
    minRating: optionalNumber(z.coerce.number().min(0).max(5)),
    startDate: optionalNumber(z.coerce.date()),
    endDate: optionalNumber(z.coerce.date()),
    lat: optionalNumber(z.coerce.number().min(-90).max(90)),
    lng: optionalNumber(z.coerce.number().min(-180).max(180)),
    radiusKm: optionalNumber(z.coerce.number().positive().max(500)),
    sort: z.enum(['relevance', 'newest', 'price_asc', 'price_desc', 'rating']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12)
  })
  .refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, {
    message: 'minPrice cannot exceed maxPrice',
    path: ['minPrice']
  })
  .refine((v) => (v.startDate === undefined) === (v.endDate === undefined), {
    message: 'Provide both startDate and endDate',
    path: ['startDate']
  })
  .refine((v) => !v.startDate || v.endDate > v.startDate, {
    message: 'endDate must be after startDate',
    path: ['endDate']
  })
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), {
    message: 'Provide both lat and lng',
    path: ['lat']
  });

export const myProductsSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});

export const moderationSchema = z
  .object({
    status: z.enum(['approved', 'rejected', 'suspended']),
    reason: z.string().trim().min(3).max(500).optional()
  })
  .refine((v) => v.status === 'approved' || v.reason, {
    message: 'A reason is required when rejecting or suspending a listing',
    path: ['reason']
  });

export const adminProductsSchema = myProductsSchema;
