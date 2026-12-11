import { api } from './api.js';

const cleanParams = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

export const bookingService = {
  quote: (payload) => api.post('/bookings/quote', payload).then((r) => r.data.data),
  create: (payload) => api.post('/bookings', payload).then((r) => r.data.data.booking),
  myBookings: (params = {}) =>
    api.get('/bookings/mine', { params: cleanParams(params) }).then((r) => ({
      bookings: r.data.data.bookings,
      pagination: r.data.meta
    })),
  ownerBookings: (params = {}) =>
    api.get('/bookings/owner', { params: cleanParams(params) }).then((r) => ({
      bookings: r.data.data.bookings,
      pagination: r.data.meta
    })),
  getOne: (id) => api.get(`/bookings/${id}`).then((r) => r.data.data.booking),
  approve: (id) => api.patch(`/bookings/${id}/approve`).then((r) => r.data.data.booking),
  reject: (id, payload) => api.patch(`/bookings/${id}/reject`, payload).then((r) => r.data.data.booking),
  handover: (id, payload = {}) => api.patch(`/bookings/${id}/handover`, payload).then((r) => r.data.data.booking),
  completeReturn: (id, payload = {}) => api.patch(`/bookings/${id}/return`, payload).then((r) => r.data.data.booking),
  cancel: (id, payload = {}) => api.patch(`/bookings/${id}/cancel`, payload).then((r) => r.data.data.booking)
};
