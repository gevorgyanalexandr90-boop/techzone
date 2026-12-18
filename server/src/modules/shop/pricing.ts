import { env } from '../../config/env';
import { round2, toNumber } from '../../utils/http';

export interface StorageOption {
  label: string;
  priceDelta: number;
}

/** Unit price for a product + selected storage option. */
export function unitPriceFor(product: { price: unknown; storageOptions: unknown }, storage: string) {
  const base = toNumber(product.price);
  const options = (Array.isArray(product.storageOptions) ? product.storageOptions : []) as StorageOption[];
  const opt = options.find((o) => o.label === storage);
  return round2(base + (opt ? Number(opt.priceDelta) || 0 : 0));
}

export function computeTotals(subtotal: number) {
  const shippingCost = subtotal === 0 || subtotal >= env.FREE_SHIPPING_THRESHOLD ? 0 : env.SHIPPING_FLAT_RATE;
  const tax = round2(subtotal * env.TAX_RATE);
  const total = round2(subtotal + shippingCost + tax);
  return { subtotal: round2(subtotal), shippingCost, tax, discount: 0, total };
}

export const storeConfig = () => ({
  taxRate: env.TAX_RATE,
  freeShippingThreshold: env.FREE_SHIPPING_THRESHOLD,
  shippingFlatRate: env.SHIPPING_FLAT_RATE,
  currency: 'USD',
  // Shown to customers who choose bank transfer. Use "\n" for line breaks in .env.
  bankDetails: env.STORE_BANK_DETAILS.replace(/\\n/g, '\n'),
});
