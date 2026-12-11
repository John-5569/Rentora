import { api } from './api.js';

export const dashboardService = {
  customer: () => api.get('/dashboard/customer').then((r) => r.data.data),
  owner: () => api.get('/dashboard/owner').then((r) => r.data.data),
  transactions: (params = {}) =>
    api.get('/dashboard/transactions', { params }).then((r) => ({
      transactions: r.data.data.transactions,
      pagination: r.data.meta
    }))
};
