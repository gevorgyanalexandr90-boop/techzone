import { create } from 'zustand';
import { api } from '@/lib/api';
import type { StoreConfig } from '@/lib/types';

interface ConfigState extends StoreConfig {
  loaded: boolean;
  load: () => Promise<void>;
}

export const useConfig = create<ConfigState>((set, get) => ({
  taxRate: 0.08,
  freeShippingThreshold: 99,
  shippingFlatRate: 9.99,
  currency: 'USD',
  bankDetails: '',
  loaded: false,
  load: async () => {
    if (get().loaded) return;
    try {
      const res = await api.get<StoreConfig>('/config');
      set({ ...res.data, loaded: true });
    } catch {
      /* keep defaults */
    }
  },
}));

export function computeTotals(subtotal: number, cfg: StoreConfig) {
  const round = (n: number) => Math.round(n * 100) / 100;
  const shippingCost = subtotal === 0 || subtotal >= cfg.freeShippingThreshold ? 0 : cfg.shippingFlatRate;
  const tax = round(subtotal * cfg.taxRate);
  return { subtotal: round(subtotal), shippingCost, tax, discount: 0, total: round(subtotal + shippingCost + tax) };
}
