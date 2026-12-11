import { describe, expect, it } from 'vitest';
import { buildPagination, buildProductQuery } from '../src/services/productQuery.js';
import { validateSpecifications } from '../src/utils/specifications.js';
import { detectImageType } from '../src/utils/imageSignature.js';
import { searchProductsSchema, createProductSchema, moderationSchema } from '../src/validators/productValidators.js';
import { slugify } from '../src/utils/slugify.js';

describe('buildProductQuery', () => {
  it('always restricts to approved and active listings', () => {
    const { filter } = buildProductQuery({ page: 1, limit: 12 });
    expect(filter.status).toBe('approved');
    expect(filter.isActive).toBe(true);
  });

  it('builds a text search and sorts by relevance', () => {
    const { filter, sort, needsScore } = buildProductQuery({ q: 'canon camera' });
    expect(filter.$text).toEqual({ $search: 'canon camera' });
    expect(needsScore).toBe(true);
    expect(sort.score).toEqual({ $meta: 'textScore' });
  });

  it('falls back to newest when relevance is requested without a query', () => {
    const { sort, needsScore } = buildProductQuery({ sort: 'relevance' });
    expect(needsScore).toBe(false);
    expect(sort).toEqual({ createdAt: -1, _id: -1 });
  });

  it('applies price bounds to the daily rate', () => {
    const { filter } = buildProductQuery({ minPrice: 100, maxPrice: 500 });
    expect(filter['pricing.daily']).toEqual({ $gte: 100, $lte: 500 });
  });

  it('requires the chosen rental unit to be priced', () => {
    expect(buildProductQuery({ rentalUnit: 'weekly' }).filter['pricing.weekly']).toEqual({ $gt: 0 });
    expect(buildProductQuery({ rentalUnit: 'daily' }).filter['pricing.daily']).toBeUndefined();
  });

  it('escapes regex characters in city filters', () => {
    const { filter } = buildProductQuery({ city: 'a.*b' });
    expect(filter['location.city'].test('a.*b city')).toBe(true);
    expect(filter['location.city'].test('axxb')).toBe(false);
  });

  it('builds a geo filter with a default radius', () => {
    const { filter } = buildProductQuery({ lat: 16.3, lng: 80.4 });
    const circle = filter['location.point'].$geoWithin.$centerSphere;
    expect(circle[0]).toEqual([80.4, 16.3]);
    expect(circle[1]).toBeCloseTo(25 / 6378.1, 6);
  });

  it('excludes booked products and overlapping blocked ranges', () => {
    const startDate = new Date('2026-12-20');
    const endDate = new Date('2026-12-25');
    const { filter } = buildProductQuery({ startDate, endDate }, { unavailableProductIds: ['a1'] });
    expect(filter._id).toEqual({ $nin: ['a1'] });
    expect(filter.blockedDates.$not.$elemMatch).toEqual({ startDate: { $lt: endDate }, endDate: { $gt: startDate } });
  });

  it('computes pagination metadata', () => {
    expect(buildPagination({ page: 2, limit: 10 }, 25)).toEqual({ page: 2, limit: 10, total: 25, totalPages: 3 });
    expect(buildPagination({ page: 1, limit: 10 }, 0).totalPages).toBe(1);
  });
});

describe('search query validation', () => {
  it('coerces numeric strings and applies defaults', () => {
    const result = searchProductsSchema.parse({ minPrice: '100', page: '2' });
    expect(result.minPrice).toBe(100);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(12);
  });

  it('rejects operator injection through object values', () => {
    expect(searchProductsSchema.safeParse({ q: { $ne: 'x' } }).success).toBe(false);
    expect(searchProductsSchema.safeParse({ city: { $regex: '.*' } }).success).toBe(false);
  });

  it('rejects inverted ranges and half-specified dates or coordinates', () => {
    expect(searchProductsSchema.safeParse({ minPrice: '500', maxPrice: '100' }).success).toBe(false);
    expect(searchProductsSchema.safeParse({ startDate: '2026-12-20' }).success).toBe(false);
    expect(searchProductsSchema.safeParse({ startDate: '2026-12-25', endDate: '2026-12-20' }).success).toBe(false);
    expect(searchProductsSchema.safeParse({ lat: '16.3' }).success).toBe(false);
  });

  it('caps page size', () => {
    expect(searchProductsSchema.safeParse({ limit: '500' }).success).toBe(false);
  });
});

describe('product input validation', () => {
  const valid = {
    title: 'Canon EOS R6',
    description: 'Full frame mirrorless camera with two batteries',
    categoryId: '65a1b2c3d4e5f60718293a4b',
    pricing: { daily: 1500 },
    location: { city: 'Guntur' }
  };

  it('accepts a minimal valid listing', () => {
    expect(createProductSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects non-positive prices', () => {
    expect(createProductSchema.safeParse({ ...valid, pricing: { daily: 0 } }).success).toBe(false);
    expect(createProductSchema.safeParse({ ...valid, pricing: { daily: -5 } }).success).toBe(false);
  });

  it('requires latitude and longitude together', () => {
    expect(createProductSchema.safeParse({ ...valid, location: { city: 'Guntur', latitude: 16 } }).success).toBe(false);
  });

  it('does not let clients set status or owner', () => {
    const parsed = createProductSchema.parse({ ...valid, status: 'approved', owner: 'x' });
    expect(parsed.status).toBeUndefined();
    expect(parsed.owner).toBeUndefined();
  });

  it('requires a reason to reject a listing', () => {
    expect(moderationSchema.safeParse({ status: 'rejected' }).success).toBe(false);
    expect(moderationSchema.safeParse({ status: 'approved' }).success).toBe(true);
  });
});

describe('validateSpecifications', () => {
  const category = {
    specFields: [
      { key: 'fuelType', label: 'Fuel type', type: 'select', options: ['Petrol', 'Diesel'], required: true },
      { key: 'seats', label: 'Seats', type: 'number', options: [], required: false }
    ]
  };

  it('accepts valid specifications and extra free-form keys', () => {
    expect(() => validateSpecifications(category, { fuelType: 'Petrol', seats: 5, color: 'Red' })).not.toThrow();
  });

  it('reports a missing required field', () => {
    expect(() => validateSpecifications(category, { seats: 5 })).toThrow('Invalid specifications');
  });

  it('rejects wrong types and unknown select options', () => {
    expect(() => validateSpecifications(category, { fuelType: 'Coal' })).toThrow();
    expect(() => validateSpecifications(category, { fuelType: 'Petrol', seats: 'five' })).toThrow();
  });

  it('rejects unsafe keys', () => {
    expect(() => validateSpecifications({ specFields: [] }, { '$where': 'x' })).toThrow();
    expect(() => validateSpecifications({ specFields: [] }, { 'a.b': 'x' })).toThrow();
  });
});

describe('image signature detection', () => {
  const pad = (bytes) => Buffer.concat([Buffer.from(bytes), Buffer.alloc(16)]);

  it('recognises JPEG, PNG and WebP', () => {
    expect(detectImageType(pad([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(detectImageType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(8)]);
    expect(detectImageType(webp)).toBe('image/webp');
  });

  it('rejects other content disguised as an image', () => {
    expect(detectImageType(Buffer.from('<script>alert(1)</script>'))).toBeNull();
    expect(detectImageType(Buffer.alloc(4))).toBeNull();
  });
});

describe('slugify', () => {
  it('creates url-safe slugs', () => {
    expect(slugify('Home appliances')).toBe('home-appliances');
    expect(slugify('Arts & Crafts!')).toBe('arts-and-crafts');
  });
});
