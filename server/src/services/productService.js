import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Booking } from '../models/Booking.js';
import { Wishlist } from '../models/Wishlist.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { validateSpecifications } from '../utils/specifications.js';
import { detectImageType } from '../utils/imageSignature.js';
import { deleteImage, uploadImageBuffer } from '../integrations/cloudinary.js';
import { MAX_IMAGES_PER_PRODUCT } from '../middleware/upload.js';
import { buildPagination, buildProductQuery } from './productQuery.js';
import { getOwnerRatingSummary } from './reviewService.js';

const OWNER_FIELDS = 'name ownerVerified avatarUrl createdAt';
const CATEGORY_FIELDS = 'name slug';
const BLOCKING_FOR_DELETE = ['pending', 'approved', 'payment_pending', 'confirmed', 'active', 'disputed'];
const BOOKING_BLOCKING_STATUSES = ['confirmed', 'active'];

const isAdmin = (user) => Boolean(user?.roles.includes('admin'));
const isOwnerOf = (user, product) =>
  Boolean(user && product?.owner) && String(product.owner._id || product.owner) === String(user._id);

const populateListing = (query) => query.populate('owner', OWNER_FIELDS).populate('category', CATEGORY_FIELDS);

const loadActiveCategory = async (categoryId) => {
  const category = await Category.findOne({ _id: categoryId, isActive: true });
  if (!category) throw ApiError.badRequest('Category does not exist or is inactive', [{ field: 'categoryId', message: 'Choose a valid category' }]);
  return category;
};

const assertCategoryRules = (category, { pricing, subcategory }) => {
  if (pricing?.hourly !== undefined && !category.supportsHourly) {
    throw ApiError.badRequest('Hourly pricing is not available for this category', [{ field: 'pricing.hourly', message: 'Remove hourly pricing' }]);
  }
  if (subcategory && category.subcategories.length && !category.subcategories.includes(subcategory)) {
    throw ApiError.badRequest('Unknown subcategory', [{ field: 'subcategory', message: `Choose one of: ${category.subcategories.join(', ')}` }]);
  }
};

const buildLocation = ({ latitude, longitude, ...rest }) => {
  const location = { ...rest };
  if (latitude !== undefined && longitude !== undefined) {
    location.point = { type: 'Point', coordinates: [longitude, latitude] };
  }
  return location;
};

const findProductOrThrow = async (id) => {
  const product = await Product.findById(id);
  if (!product) throw ApiError.notFound('Product not found');
  return product;
};

const assertCanManage = (user, product) => {
  if (!isOwnerOf(user, product) && !isAdmin(user)) throw ApiError.forbidden('You can only manage your own listings');
};

const findUnavailableProductIds = (startDate, endDate) =>
  Booking.find({ status: { $in: BOOKING_BLOCKING_STATUSES }, startDate: { $lt: endDate }, endDate: { $gt: startDate } }).distinct('product');

const resolveCategoryFilter = async (value) => {
  if (!value) return { categoryId: undefined, empty: false };
  const category = /^[a-f\d]{24}$/i.test(value) ? await Category.findById(value) : await Category.findOne({ slug: value.toLowerCase() });
  return category ? { categoryId: category._id, empty: false } : { categoryId: undefined, empty: true };
};

export const searchProducts = async (params) => {
  const { categoryId, empty } = await resolveCategoryFilter(params.category);
  if (empty) return { items: [], pagination: buildPagination(params, 0) };

  const unavailableProductIds =
    params.startDate && params.endDate ? await findUnavailableProductIds(params.startDate, params.endDate) : [];
  const { filter, sort, needsScore } = buildProductQuery(params, { categoryId, unavailableProductIds });

  let query = Product.find(filter).select('-reportCount -blockedDates');
  if (needsScore) query = query.select({ score: { $meta: 'textScore' } });
  query = populateListing(query.sort(sort).skip((params.page - 1) * params.limit).limit(params.limit));

  const [items, total] = await Promise.all([query, Product.countDocuments(filter)]);
  return { items, pagination: buildPagination(params, total) };
};

export const getProductForViewer = async (id, viewer) => {
  const product = await populateListing(Product.findById(id));
  if (!product) throw ApiError.notFound('Product not found');
  const isPublic = product.status === 'approved' && product.isActive;
  if (!isPublic && !isOwnerOf(viewer, product) && !isAdmin(viewer)) throw ApiError.notFound('Product not found');
  const ownerId = product.owner?._id || product.owner;
  const ownerRating = ownerId ? await getOwnerRatingSummary(ownerId) : { average: 0, count: 0 };
  return { ...product.toJSON(), ownerRating };
};

export const listOwnProducts = async (owner, { status, page, limit }) => {
  const filter = { owner: owner._id };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    populateListing(Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Product.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const createProduct = async (owner, input) => {
  const { categoryId, location, specifications, ...rest } = input;
  const category = await loadActiveCategory(categoryId);
  assertCategoryRules(category, input);
  validateSpecifications(category, specifications);

  const product = await Product.create({
    ...rest,
    owner: owner._id,
    category: category._id,
    location: buildLocation(location),
    specifications,
    status: 'pending'
  });
  return populateListing(Product.findById(product._id));
};

export const updateProduct = async (user, id, changes) => {
  const product = await findProductOrThrow(id);
  assertCanManage(user, product);

  const { categoryId, location, specifications, pricing, ...rest } = changes;
  const category = categoryId ? await loadActiveCategory(categoryId) : await Category.findById(product.category);

  assertCategoryRules(category, {
    pricing: pricing ?? product.pricing.toObject(),
    subcategory: rest.subcategory ?? product.subcategory
  });

  if (categoryId || specifications) {
    validateSpecifications(category, specifications ?? Object.fromEntries(product.specifications));
  }

  Object.assign(product, rest);
  if (categoryId) product.category = category._id;
  if (specifications) product.specifications = specifications;
  if (pricing) product.pricing = { ...pricing, currency: product.pricing.currency };
  if (location) product.location = buildLocation(location);
  if (product.status === 'rejected') product.status = 'pending';

  await product.save();
  return populateListing(Product.findById(product._id));
};

export const deleteProduct = async (user, id) => {
  const product = await findProductOrThrow(id);
  assertCanManage(user, product);

  const hasOpenBookings = await Booking.exists({ product: product._id, status: { $in: BLOCKING_FOR_DELETE } });
  if (hasOpenBookings) throw ApiError.conflict('This listing has open bookings. Deactivate it instead of deleting it');

  await Promise.all(product.images.map((image) => deleteImage(image.publicId)));
  await Wishlist.deleteMany({ product: product._id });
  await product.deleteOne();
  await AuditLog.create({ actor: user._id, action: 'product_deleted', entityType: 'Product', entityId: product._id });
};

export const addProductImages = async (user, id, files) => {
  const product = await findProductOrThrow(id);
  assertCanManage(user, product);

  if (!files?.length) throw ApiError.badRequest('Attach at least one image in the "images" field');
  if (product.images.length + files.length > MAX_IMAGES_PER_PRODUCT) {
    throw ApiError.badRequest(`A listing can have at most ${MAX_IMAGES_PER_PRODUCT} images`);
  }
  const invalid = files.find((file) => detectImageType(file.buffer) !== file.mimetype);
  if (invalid) throw ApiError.badRequest(`${invalid.originalname} is not a valid ${invalid.mimetype} image`);

  const results = await Promise.allSettled(files.map((file) => uploadImageBuffer(file.buffer)));
  const uploaded = results.filter((item) => item.status === 'fulfilled').map((item) => item.value);
  const rejected = results.find((item) => item.status === 'rejected');
  if (rejected) {
    await Promise.all(uploaded.map((image) => deleteImage(image.publicId)));
    throw rejected.reason;
  }

  product.images.push(...uploaded);
  await product.save();
  return populateListing(Product.findById(product._id));
};

export const removeProductImage = async (user, id, publicId) => {
  const product = await findProductOrThrow(id);
  assertCanManage(user, product);

  const index = product.images.findIndex((image) => image.publicId === publicId);
  if (index === -1) throw ApiError.notFound('Image not found on this listing');

  product.images.splice(index, 1);
  await product.save();
  await deleteImage(publicId);
  return populateListing(Product.findById(product._id));
};

export const listProductsForModeration = async ({ status, page, limit }) => {
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    populateListing(Product.find(filter).sort({ createdAt: 1 }).skip((page - 1) * limit).limit(limit)),
    Product.countDocuments(filter)
  ]);
  return { items, pagination: buildPagination({ page, limit }, total) };
};

export const moderateProduct = async (admin, id, { status, reason }) => {
  const product = await findProductOrThrow(id);
  product.status = status;
  await product.save();

  await AuditLog.create({
    actor: admin._id,
    action: `product_${status}`,
    entityType: 'Product',
    entityId: product._id,
    metadata: { reason }
  });
  await Notification.create({
    user: product.owner,
    type: 'listing_moderation',
    title: `Your listing was ${status}`,
    message: reason ? `"${product.title}": ${reason}` : `"${product.title}" is now ${status}.`,
    link: `/owner/listings/${product._id}`
  });

  return populateListing(Product.findById(product._id));
};
