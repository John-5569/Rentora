import { api } from './api.js';

const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

export const adminService = {
  stats: () => api.get('/admin/stats').then((r) => r.data.data),
  users: (params = {}) =>
    api.get('/admin/users', { params: cleanParams(params) }).then((r) => ({
      users: r.data.data.users,
      pagination: r.data.meta
    })),
  updateUserStatus: (id, payload) => api.patch(`/admin/users/${id}/status`, payload).then((r) => r.data.data.user),
  verifyOwner: (id, verified) => api.patch(`/admin/users/${id}/verify-owner`, { verified }).then((r) => r.data.data.user),
  products: (params = {}) =>
    api.get('/admin/products', { params: cleanParams(params) }).then((r) => ({
      products: r.data.data.products,
      pagination: r.data.meta
    })),
  moderateProduct: (id, payload) => api.patch(`/admin/products/${id}/status`, payload).then((r) => r.data.data.product),
  bookings: (params = {}) =>
    api.get('/admin/bookings', { params: cleanParams(params) }).then((r) => ({
      bookings: r.data.data.bookings,
      pagination: r.data.meta
    })),
  disputes: (params = {}) =>
    api.get('/admin/disputes', { params: cleanParams(params) }).then((r) => ({
      disputes: r.data.data.disputes,
      pagination: r.data.meta
    })),
  resolveDispute: (id, payload) => api.patch(`/admin/disputes/${id}`, payload).then((r) => r.data.data.dispute),
  reports: (params = {}) =>
    api.get('/admin/reports', { params: cleanParams(params) }).then((r) => ({
      reports: r.data.data.reports,
      pagination: r.data.meta
    })),
  reviewReport: (id, payload) => api.patch(`/admin/reports/${id}`, payload).then((r) => r.data.data.report),
  createCategory: (payload) => api.post('/categories', payload).then((r) => r.data.data.category),
  updateCategory: (id, payload) => api.patch(`/categories/${id}`, payload).then((r) => r.data.data.category),
  deleteCategory: (id) => api.delete(`/categories/${id}`)
};
