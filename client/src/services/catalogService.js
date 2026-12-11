import { api } from './api.js';

const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

export const catalogService = {
  categories: (includeInactive = false) =>
    api.get('/categories', { params: includeInactive ? { includeInactive: true } : {} }).then((r) => r.data.data.categories),
  category: (idOrSlug) => api.get(`/categories/${idOrSlug}`).then((r) => r.data.data.category),
  search: (params) =>
    api.get('/products', { params: cleanParams(params) }).then((r) => ({
      products: r.data.data.products,
      pagination: r.data.meta
    })),
  product: (id) => api.get(`/products/${id}`).then((r) => r.data.data.product),
  availability: (id) => api.get(`/products/${id}/availability`).then((r) => r.data.data),
  myProducts: (params = {}) =>
    api.get('/products/mine', { params: cleanParams(params) }).then((r) => ({
      products: r.data.data.products,
      pagination: r.data.meta
    })),
  createProduct: (payload) => api.post('/products', payload).then((r) => r.data.data.product),
  updateProduct: (id, payload) => api.patch(`/products/${id}`, payload).then((r) => r.data.data.product),
  deleteProduct: (id) => api.delete(`/products/${id}`),
  uploadImages: (id, formData) =>
    api.post(`/products/${id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data.data.product),
  removeImage: (id, publicId) =>
    api.delete(`/products/${id}/images`, { params: { publicId } }).then((r) => r.data.data.product),
  addBlockedDates: (id, payload) =>
    api.post(`/products/${id}/blocked-dates`, payload).then((r) => r.data.data.blockedDates),
  removeBlockedDates: (id, blockId) =>
    api.delete(`/products/${id}/blocked-dates/${blockId}`).then((r) => r.data.data.blockedDates),
  reportProduct: (id, payload) => api.post(`/products/${id}/report`, payload).then((r) => r.data.data.report)
};
