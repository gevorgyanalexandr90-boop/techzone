import { create } from 'zustand';
import { api } from '@/lib/api';

interface WishlistState {
  ids: Set<string>;
  load: () => Promise<void>;
  toggle: (productId: string) => Promise<boolean>;
  has: (productId: string) => boolean;
  reset: () => void;
}

export const useWishlist = create<WishlistState>((set, get) => ({
  ids: new Set(),
  load: async () => {
    try {
      const res = await api.get<string[]>('/wishlist/ids');
      set({ ids: new Set(res.data) });
    } catch {
      set({ ids: new Set() });
    }
  },
  has: (id) => get().ids.has(id),
  toggle: async (id) => {
    const had = get().ids.has(id);
    const optimistic = new Set(get().ids);
    if (had) optimistic.delete(id);
    else optimistic.add(id);
    set({ ids: optimistic });
    try {
      if (had) await api.delete(`/wishlist/${id}`);
      else await api.post(`/wishlist/${id}`);
      return !had;
    } catch (e) {
      const rollback = new Set(get().ids);
      if (had) rollback.add(id);
      else rollback.delete(id);
      set({ ids: rollback });
      throw e;
    }
  },
  reset: () => set({ ids: new Set() }),
}));
