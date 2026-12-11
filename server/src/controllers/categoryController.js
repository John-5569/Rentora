import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as categoryService from '../services/categoryService.js';

export const list = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && req.user?.roles.includes('admin');
  sendSuccess(res, { categories: await categoryService.listCategories({ includeInactive }) });
});

export const getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, { category: await categoryService.getCategoryBySlugOrId(req.params.idOrSlug) });
});

export const create = asyncHandler(async (req, res) => {
  sendSuccess(res, { category: await categoryService.createCategory(req.user, req.body) }, 'Category created', 201);
});

export const update = asyncHandler(async (req, res) => {
  sendSuccess(res, { category: await categoryService.updateCategory(req.user, req.params.id, req.body) }, 'Category updated');
});

export const remove = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.user, req.params.id);
  sendSuccess(res, null, 'Category deleted');
});
