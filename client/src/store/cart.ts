import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '@/lib/api';
import type { Cart, CartLine, Product } from '@/lib/types';
import { useAuth } from './auth';
import { computeTotals, useConfig } from './config';

/**
 * Cart store.
 * - Signed-in users: the server is the source of truth (/api/cart).
 * - Guests: lines are kept in localStorage and merged into the server cart on sign-in.
 */

const EMPTY: Cart = { items: [], itemCount: 0, subtotal: 0, shippingCost: 0, tax: 0, discount: 0, total: 0 };
const MAX_QTY = 10;

interface CartState {
  cart: Cart;
  guestLines: CartLine[];
  loading: boolean;
  drawerOpen: boolean;
  setDrawer: (open: boolean) => void;
  refresh: () => Promise<void>;
  add: (product: Product, quantity?: number, color?: string, storage?: string) => Promise<void>;
  update: (lineId: string, quantity: number) => Promise<void>;
  remove: (lineId: string) => Promise<void>;
  clear: () => Promise<void>;
  mergeGuest: () => Promise<string[]>;
  reset: () => void;
}

const isAuthed = () => !!useAuth.getState().token;

function unitPrice(p: Product, storage: string) {
  const opt = p.storageOptions?.find((o) => o.label === storage);
  return Math.round((p.price + (opt?.priceDelta ?? 0)) * 100) / 100;
}

function guestCart(lines: CartLine[]): Cart {
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  return {
    items: lines,
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    ...computeTotals(subtotal, useConfig.getState()),
  };
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      cart: EMPTY,
      guestLines: [],
      loading: false,
      drawerOpen: false,
      setDrawer: (open) => set({ drawerOpen: open }),

      refresh: async () => {
        if (!isAuthed()) {
          set({ cart: guestCart(get().guestLines) });
          return;
        }
        set({ loading: true });
        try {
          const res = await api.get<Cart>('/cart');
          set({ cart: res.data });
        } finally {
          set({ loading: false });
        }
      },

      add: async (product, quantity = 1, color = '', storage = '') => {
        const c = color || product.colors?.[0]?.name || '';
        const s = storage || product.storageOptions?.[0]?.label || '';
        if (isAuthed()) {
          const res = await api.post<Cart>('/cart/items', { productId: product.id, quantity, color: c, storage: s });
          set({ cart: res.data });
          return;
        }
        if (product.stock <= 0) throw new Error(`${product.name} is out of stock`);
        const id = `${product.id}|${c}|${s}`;
        const lines = [...get().guestLines];
        const idx = lines.findIndex((l) => l.id === id);
        const current = idx >= 0 ? lines[idx].quantity : 0;
        const qty = Math.min(MAX_QTY, current + quantity);
        if (qty > product.stock) throw new Error(`Only ${product.stock} unit(s) of ${product.name} available`);
        const price = unitPrice(product, s);
        const line: CartLine = {
          id,
          quantity: qty,
          color: c,
          storage: s,
          unitPrice: price,
          lineTotal: Math.round(price * qty * 100) / 100,
          available: product.stock,
          isAvailable: true,
          product,
        };
        if (idx >= 0) lines[idx] = line;
        else lines.push(line);
        set({ guestLines: lines, cart: guestCart(lines) });
      },

      update: async (lineId, quantity) => {
        if (isAuthed()) {
          const res = await api.patch<Cart>(`/cart/items/${lineId}`, { quantity });
          set({ cart: res.data });
          return;
        }
        const lines = get().guestLines.map((l) => {
          if (l.id !== lineId) return l;
          if (quantity > l.product.stock) throw new Error(`Only ${l.product.stock} unit(s) available`);
          return { ...l, quantity, lineTotal: Math.round(l.unitPrice * quantity * 100) / 100 };
        });
        set({ guestLines: lines, cart: guestCart(lines) });
      },

      remove: async (lineId) => {
        if (isAuthed()) {
          const res = await api.delete<Cart>(`/cart/items/${lineId}`);
          set({ cart: res.data });
          return;
        }
        const lines = get().guestLines.filter((l) => l.id !== lineId);
        set({ guestLines: lines, cart: guestCart(lines) });
      },

      clear: async () => {
        if (isAuthed()) {
          const res = await api.delete<Cart>('/cart');
          set({ cart: res.data });
          return;
        }
        set({ guestLines: [], cart: EMPTY });
      },

      mergeGuest: async () => {
        const lines = get().guestLines;
        if (!lines.length) {
          await get().refresh();
          return [];
        }
        const res = await api.post<Cart>('/cart/merge', {
          items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity, color: l.color, storage: l.storage })),
        });
        set({ cart: res.data, guestLines: [] });
        return (res.skipped as string[]) ?? [];
      },

      reset: () => set({ cart: guestCart(get().guestLines) }),
    }),
    { name: 'tz-cart', partialize: (s) => ({ guestLines: s.guestLines }) },
  ),
);
