import { api } from './api.js';

export const socialService = {
  featuredReviews: () => api.get('/reviews/featured').then((r) => r.data.data.reviews),
  productReviews: (productId, params = {}) =>
    api.get(`/reviews/product/${productId}`, { params }).then((r) => ({
      reviews: r.data.data.reviews,
      pagination: r.data.meta
    })),
  ownerReviews: (params = {}) =>
    api.get('/reviews/owner', { params }).then((r) => ({
      reviews: r.data.data.reviews,
      summary: r.data.data.summary,
      pagination: r.data.meta
    })),
  myReviews: (params = {}) =>
    api.get('/reviews/mine', { params }).then((r) => ({
      reviews: r.data.data.reviews,
      pagination: r.data.meta
    })),
  submitReview: (payload) => api.post('/reviews', payload).then((r) => r.data.data.review),

  wishlist: (params = {}) =>
    api.get('/wishlist', { params }).then((r) => ({
      products: r.data.data.products,
      pagination: r.data.meta
    })),
  wishlistIds: () => api.get('/wishlist/ids').then((r) => r.data.data.productIds),
  addWishlist: (productId) => api.post(`/wishlist/${productId}`).then((r) => r.data.data.productIds),
  removeWishlist: (productId) => api.delete(`/wishlist/${productId}`).then((r) => r.data.data.productIds),

  notifications: (params = {}) =>
    api.get('/notifications', { params }).then((r) => ({
      notifications: r.data.data.notifications,
      unreadCount: r.data.data.unreadCount,
      pagination: r.data.meta
    })),
  markNotificationRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data.data.notification),
  markAllNotificationsRead: () => api.patch('/notifications/read-all'),

  conversations: () => api.get('/messages/conversations').then((r) => r.data.data.conversations),
  startConversation: (payload) => api.post('/messages/conversations', payload).then((r) => r.data.data.conversation),
  conversationMessages: (id, params = {}) =>
    api.get(`/messages/conversations/${id}`, { params }).then((r) => ({
      conversation: r.data.data.conversation,
      messages: r.data.data.messages,
      pagination: r.data.meta
    })),
  sendMessage: (id, body) => api.post(`/messages/conversations/${id}`, { body }).then((r) => r.data.data.message),

  myDisputes: (params = {}) =>
    api.get('/disputes/mine', { params }).then((r) => ({
      disputes: r.data.data.disputes,
      pagination: r.data.meta
    })),
  createDispute: (payload) => api.post('/disputes', payload).then((r) => r.data.data.dispute),

  savedSearches: () => api.get('/saved-searches').then((r) => r.data.data.savedSearches),
  saveSearch: (payload) => api.post('/saved-searches', payload).then((r) => r.data.data.savedSearch),
  deleteSavedSearch: (id) => api.delete(`/saved-searches/${id}`)
};
