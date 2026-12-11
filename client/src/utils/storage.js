const TOKEN_KEY = 'rentora_token';
const RECENT_KEY = 'rentora_recent_products';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY)
};

export const recentStorage = {
  get: () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
  add: (product) => {
    if (!product?.id) return;
    const summary = {
      id: product.id,
      title: product.title,
      images: product.images?.slice(0, 1) || [],
      pricing: product.pricing,
      location: product.location,
      ratingAverage: product.ratingAverage,
      ratingCount: product.ratingCount,
      isActive: product.isActive
    };
    const next = [summary, ...recentStorage.get().filter((item) => item.id !== product.id)].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }
};
