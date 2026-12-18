import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { OrderStatus, PaymentMethod, PaymentStatus } from './types';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const formatPrice = (n: number) => currency.format(n || 0);
export const formatCompact = (n: number) => compact.format(n || 0);
export const formatDate = (d: string | Date, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) =>
  new Intl.DateTimeFormat('en-US', opts).format(new Date(d));

export const STATUS_STYLES: Record<OrderStatus, string> = {
  PENDING: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  PROCESSING: 'bg-electric-500/10 text-electric-600 dark:text-electric-400 ring-electric-500/20',
  SHIPPED: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20',
  DELIVERED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  CANCELLED: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20',
};

export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  PENDING: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  PAID: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  REFUNDED: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-slate-500/20',
  FAILED: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CARD: 'Credit / Debit card',
  PAYPAL: 'PayPal',
  CASH_ON_DELIVERY: 'Cash on delivery',
  BANK_TRANSFER: 'Bank transfer',
};

export const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

export const initials = (first?: string, last?: string) => `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase() || 'U';
