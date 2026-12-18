import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, CheckCircle2, Mail, Package } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import { ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import type { Order } from '@/lib/types';
import { formatDate, formatPrice, PAYMENT_LABELS } from '@/lib/utils';
import { useConfig } from '@/store/config';

export default function OrderConfirmation() {
  const { id } = useParams();
  const { data: order, loading, error, refetch } = useApi<Order>(`/orders/${id}`);
  const bankDetails = useConfig((s) => s.bankDetails);
  if (loading) return <PageLoader />;
  if (error || !order) return <ErrorState message={error ?? 'Order not found'} onRetry={refetch} className="min-h-[60vh]" />;

  const a = order.shippingAddress;
  return (
    <div className="container-tz max-w-3xl py-14">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }} className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10">
          <CheckCircle2 className="h-11 w-11 text-emerald-500" />
        </motion.div>
        <h1 className="mt-6 text-3xl font-bold sm:text-4xl">Thank you for your order!</h1>
        <p className="mt-3 text-slate-500 dark:text-slate-400">
          Order <span className="font-mono font-semibold text-ink-900 dark:text-white">{order.orderNumber}</span> was placed on {formatDate(order.createdAt, { dateStyle: 'long', timeStyle: 'short' })}.
        </p>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-slate-500">
          <Mail className="h-4 w-4" /> Contact email: {order.customerEmail}
        </p>
      </motion.div>

      {order.paymentMethod === 'BANK_TRANSFER' && (
        <div className="mt-10 rounded-2xl border border-electric-500/30 bg-electric-500/5 p-6">
          <p className="flex items-center gap-2 font-semibold">
            <Building2 className="h-5 w-5 text-electric-500" /> Complete your bank transfer
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Transfer <b>{formatPrice(order.total)}</b> using <b className="font-mono">{order.orderNumber}</b> as the payment reference. Your order ships as soon as the payment is received.
          </p>
          {bankDetails && <pre className="mt-4 rounded-xl bg-white p-4 font-mono text-xs whitespace-pre-wrap dark:bg-ink-900">{bankDetails}</pre>}
        </div>
      )}

      <div className="card mt-10 overflow-hidden">
        <div className="grid gap-6 border-b border-slate-100 p-6 sm:grid-cols-3 dark:border-white/5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Shipping to</p>
            <p className="mt-2 text-sm">
              {a.fullName}
              <br />
              {a.line1}
              {a.line2 && <>, {a.line2}</>}
              <br />
              {a.city}
              {a.state && `, ${a.state}`} {a.postalCode}
              <br />
              {a.country}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Payment</p>
            <p className="mt-2 text-sm">{PAYMENT_LABELS[order.paymentMethod]}</p>
            <p className="text-xs text-slate-500">Status: {order.paymentStatus.toLowerCase()}</p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Total</p>
            <p className="mt-2 font-display text-2xl font-bold">{formatPrice(order.total)}</p>
          </div>
        </div>
        <ul className="divide-y divide-slate-100 dark:divide-white/5">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 p-5">
              <ProductImage src={i.image} alt={i.productName} className="h-16 w-16 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{i.productName}</p>
                <p className="text-xs text-slate-500">
                  {[i.color, i.storage].filter(Boolean).join(' · ')} · Qty {i.quantity}
                </p>
              </div>
              <span className="font-semibold">{formatPrice(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-slate-100 bg-slate-50/50 p-6 text-sm dark:border-white/5 dark:bg-white/[0.02]">
          <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Shipping</dt><dd>{order.shippingCost ? formatPrice(order.shippingCost) : 'Free'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{formatPrice(order.tax)}</dd></div>
          <div className="flex justify-between pt-2 text-base font-bold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to={`/account/orders/${order.id}`}>
          <Button variant="outline" className="w-full">
            <Package className="h-4 w-4" /> Track order
          </Button>
        </Link>
        <Link to="/shop">
          <Button className="w-full">Continue shopping</Button>
        </Link>
      </div>
    </div>
  );
}
