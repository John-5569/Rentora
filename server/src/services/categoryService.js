import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { AuditLog } from '../models/AuditLog.js';
import { ApiError } from '../utils/ApiError.js';
import { slugify } from '../utils/slugify.js';

export const listCategories = ({ includeInactive = false } = {}) =>
  Category.find(includeInactive ? {} : { isActive: true }).sort({ sortOrder: 1, name: 1 });

export const getCategoryBySlugOrId = async (value) => {
  const category = /^[a-f\d]{24}$/i.test(value)
    ? await Category.findById(value)
    : await Category.findOne({ slug: value.toLowerCase() });
  if (!category) throw ApiError.notFound('Category not found');
  return category;
};

export const createCategory = async (admin, input) => {
  const slug = slugify(input.name);
  if (!slug) throw ApiError.badRequest('Category name must contain letters or numbers');
  const category = await Category.create({ ...input, slug });
  await AuditLog.create({ actor: admin._id, action: 'category_created', entityType: 'Category', entityId: category._id });
  return category;
};

export const updateCategory = async (admin, id, changes) => {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');
  Object.assign(category, changes);
  if (changes.name) category.slug = slugify(changes.name);
  await category.save();
  await AuditLog.create({ actor: admin._id, action: 'category_updated', entityType: 'Category', entityId: category._id });
  return category;
};

export const deleteCategory = async (admin, id) => {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found');
  const inUse = await Product.exists({ category: category._id });
  if (inUse) throw ApiError.conflict('Category has listings. Deactivate it instead of deleting it');
  await category.deleteOne();
  await AuditLog.create({ actor: admin._id, action: 'category_deleted', entityType: 'Category', entityId: category._id });
};
