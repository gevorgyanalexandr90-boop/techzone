import { toNumber } from './http';

type WithDecimals = {
  price: unknown;
  compareAtPrice?: unknown;
  [k: string]: unknown;
};

/** Converts Prisma Decimal fields to numbers and adds a computed discount %. */
export function serializeProduct<T extends WithDecimals>(p: T) {
  const price = toNumber(p.price);
  const compareAtPrice = p.compareAtPrice != null ? toNumber(p.compareAtPrice) : null;
  const discountPercent =
    compareAtPrice && compareAtPrice > price ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100) : 0;
  return { ...p, price, compareAtPrice, discountPercent };
}

export function serializeOrder<
  T extends { subtotal: unknown; shippingCost: unknown; tax: unknown; discount: unknown; total: unknown; items?: { unitPrice: unknown }[] },
>(o: T) {
  return {
    ...o,
    subtotal: toNumber(o.subtotal),
    shippingCost: toNumber(o.shippingCost),
    tax: toNumber(o.tax),
    discount: toNumber(o.discount),
    total: toNumber(o.total),
    ...(o.items ? { items: o.items.map((i) => ({ ...i, unitPrice: toNumber(i.unitPrice) })) } : {}),
  };
}

export const publicUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  avatarUrl: true,
  role: true,
  createdAt: true,
} as const;
