import { escapeRegex } from '../utils/escapeRegex.js';

const EARTH_RADIUS_KM = 6378.1;
const DEFAULT_RADIUS_KM = 25;

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { 'pricing.daily': 1, _id: 1 },
  price_desc: { 'pricing.daily': -1, _id: 1 },
  rating: { ratingAverage: -1, ratingCount: -1, _id: 1 }
};

const resolveSort = ({ sort, q }) => {
  if (q && (sort === undefined || sort === 'relevance')) {
    return { sort: { score: { $meta: 'textScore' }, _id: 1 }, needsScore: true };
  }
  return { sort: SORTS[sort] || SORTS.newest, needsScore: false };
};

export const buildProductQuery = (params, { categoryId, unavailableProductIds = [] } = {}) => {
  const filter = { status: 'approved', isActive: true };

  if (params.q) filter.$text = { $search: params.q };
  if (categoryId) filter.category = categoryId;
  if (params.condition) filter.condition = params.condition;
  if (params.city) filter['location.city'] = new RegExp(`^${escapeRegex(params.city)}`, 'i');
  if (params.minRating !== undefined) filter.ratingAverage = { $gte: params.minRating };

  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    filter['pricing.daily'] = {};
    if (params.minPrice !== undefined) filter['pricing.daily'].$gte = params.minPrice;
    if (params.maxPrice !== undefined) filter['pricing.daily'].$lte = params.maxPrice;
  }

  if (params.rentalUnit && params.rentalUnit !== 'daily') {
    filter[`pricing.${params.rentalUnit}`] = { $gt: 0 };
  }

  if (params.lat !== undefined && params.lng !== undefined) {
    const radiusKm = params.radiusKm ?? DEFAULT_RADIUS_KM;
    filter['location.point'] = { $geoWithin: { $centerSphere: [[params.lng, params.lat], radiusKm / EARTH_RADIUS_KM] } };
  }

  if (params.startDate && params.endDate) {
    filter.blockedDates = {
      $not: { $elemMatch: { startDate: { $lt: params.endDate }, endDate: { $gt: params.startDate } } }
    };
    if (unavailableProductIds.length) filter._id = { $nin: unavailableProductIds };
  }

  return { filter, ...resolveSort(params) };
};

export const buildPagination = ({ page, limit }, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit))
});
