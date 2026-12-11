import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as productService from '../services/productService.js';
import * as availabilityService from '../services/availabilityService.js';
import * as bookingService from '../services/bookingService.js';
import * as disputeService from '../services/disputeService.js';

export const search = asyncHandler(async (req, res) => {
  const { items, pagination } = await productService.searchProducts(req.query);
  sendSuccess(res, { products: items }, 'Products retrieved', 200, pagination);
});

export const getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, { product: await productService.getProductForViewer(req.params.id, req.user) });
});

export const listMine = asyncHandler(async (req, res) => {
  const { items, pagination } = await productService.listOwnProducts(req.user, req.query);
  sendSuccess(res, { products: items }, 'Listings retrieved', 200, pagination);
});

export const create = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.user, req.body);
  sendSuccess(res, { product }, 'Listing created and sent for review', 201);
});

export const update = asyncHandler(async (req, res) => {
  sendSuccess(res, { product: await productService.updateProduct(req.user, req.params.id, req.body) }, 'Listing updated');
});

export const remove = asyncHandler(async (req, res) => {
  await productService.deleteProduct(req.user, req.params.id);
  sendSuccess(res, null, 'Listing deleted');
});

export const addImages = asyncHandler(async (req, res) => {
  const product = await productService.addProductImages(req.user, req.params.id, req.files);
  sendSuccess(res, { product }, 'Images uploaded', 201);
});

export const removeImage = asyncHandler(async (req, res) => {
  const { publicId } = req.query;
  if (typeof publicId !== 'string' || !publicId) throw ApiError.badRequest('publicId query parameter is required');
  sendSuccess(res, { product: await productService.removeProductImage(req.user, req.params.id, publicId) }, 'Image removed');
});

export const listForModeration = asyncHandler(async (req, res) => {
  const { items, pagination } = await productService.listProductsForModeration(req.query);
  sendSuccess(res, { products: items }, 'Listings retrieved', 200, pagination);
});

export const moderate = asyncHandler(async (req, res) => {
  sendSuccess(res, { product: await productService.moderateProduct(req.user, req.params.id, req.body) }, 'Listing moderated');
});

export const availability = asyncHandler(async (req, res) => {
  const data = await availabilityService.getProductAvailability(req.params.id);
  sendSuccess(res, data);
});

export const addBlockedDates = asyncHandler(async (req, res) => {
  const blockedDates = await bookingService.addBlockedDates(req.user, req.params.id, req.body);
  sendSuccess(res, { blockedDates }, 'Blocked dates added', 201);
});

export const removeBlockedDates = asyncHandler(async (req, res) => {
  const blockedDates = await bookingService.removeBlockedDates(req.user, req.params.id, req.params.blockId);
  sendSuccess(res, { blockedDates }, 'Blocked dates removed');
});

export const report = asyncHandler(async (req, res) => {
  const created = await disputeService.createReport(req.user, req.params.id, req.body);
  sendSuccess(res, { report: created }, 'Listing reported for review', 201);
});
