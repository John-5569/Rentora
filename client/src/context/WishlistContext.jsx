import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { socialService } from '../services/socialService.js';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [wishlistIds, setWishlistIds] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const notifData = await socialService.notifications({ page: 1, limit: 1 });
      setUnreadNotifications(notifData.unreadCount || 0);
    } catch {
      setUnreadNotifications(0);
    }
  }, [isAuthenticated]);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistIds([]);
      setUnreadNotifications(0);
      return;
    }
    try {
      const [ids, notifData] = await Promise.all([
        socialService.wishlistIds(),
        socialService.notifications({ page: 1, limit: 1 })
      ]);
      setWishlistIds(ids);
      setUnreadNotifications(notifData.unreadCount || 0);
    } catch {
      setWishlistIds([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggleWishlist = useCallback(
    async (productId) => {
      if (!isAuthenticated) return false;
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? await socialService.removeWishlist(productId)
        : await socialService.addWishlist(productId);
      setWishlistIds(next);
      return !exists;
    },
    [isAuthenticated, wishlistIds]
  );

  const value = useMemo(
    () => ({
      wishlistIds,
      unreadNotifications,
      setUnreadNotifications,
      toggleWishlist,
      refresh,
      refreshNotifications
    }),
    [wishlistIds, unreadNotifications, toggleWishlist, refresh, refreshNotifications]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
