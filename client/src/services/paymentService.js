import { api } from './api.js';

export const paymentService = {
  config: () => api.get('/payments/config').then((r) => r.data.data),
  createIntent: (bookingId) => api.post('/payments/intent', { bookingId }).then((r) => r.data.data),
  confirmMock: (payload) => api.post('/payments/confirm-mock', payload).then((r) => r.data.data),
  myPayments: (params = {}) =>
    api.get('/payments/mine', { params }).then((r) => ({
      payments: r.data.data.payments,
      pagination: r.data.meta
    }))
};
