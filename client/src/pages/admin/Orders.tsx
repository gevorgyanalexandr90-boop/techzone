import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Field';
import { Modal, Pagination, ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, errorMessage } from '@/lib/api';
import type { Order, OrderStatus, PageMeta, PaymentStatus } from '@/lib/types';
import { cn, formatDate, formatPrice, PAYMENT_LABELS, PAYMENT_STATUS_STYLES, titleCase } from '@/lib/utils';
import { StatusBadge } from '../account/Orders';
import { AdminPageHeader } from './AdminLayout';
import { SearchInput, Tabs, td, th } from './shared';

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

function OrderDrawer({ order, onClose, onUpdated }: { order: Order | null; onClose: () => void; onUpdated: (o: Order) => void }) {
  const [busy, setBusy] = useState(false);
  if (!order) return <Modal open={false} onClose={onClose}>{null}</Modal>;
  const a = order.shippingAddress;

  const setStatus = async (status: OrderStatus) => {
    if (status === 'CANCELLED' && !window.confirm('Cancel this order? Items will be returned to stock.')) return;
    setBusy(true);
    try {
      const res = await api.patch<Order>(`/admin/orders/${order.id}/status`, { status });
      onUpdated(res.data);
      toast.success(`Order marked as ${titleCase(status).toLowerCase()}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const setPayment = async (paymentStatus: PaymentStatus) => {
    setBusy(true);
    try {
      const res = await api.patch<Order>(`/admin/orders/${order.id}/payment`, { paymentStatus });
      onUpdated(res.data);
      toast.success('Payment status updated');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={!!order} onClose={onClose} side="right" size="lg" title={<span className="font-mono">{order.orderNumber}</span>}>
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <Badge className={PAYMENT_STATUS_STYLES[order.paymentStatus]}>Payment {order.paymentStatus.toLowerCase()}</Badge>
          <span className="text-xs text-slate-500">{formatDate(order.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4 dark:border-white/10">
            <p className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">Order status</p>
            {NEXT[order.status].length ? (
              <Select aria-label="Update status" value="" disabled={busy} onChange={(e) => e.target.value && setStatus(e.target.value as OrderStatus)} className="py-2">
                <option value="">Move to…</option>
                {NEXT[order.status].map((s) => (
                  <option key={s} value={s}>{titleCase(s)}</option>
                ))}
              </Select>
            ) : (
              <p className="text-sm text-slate-500">Final status — no further changes.</p>
            )}
          </div>
          <div className="rounded-2xl border border-slate-200 p-4 dark:border-white/10">
            <p className="mb-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">Payment · {PAYMENT_LABELS[order.paymentMethod]}</p>
            <Select aria-label="Payment status" value={order.paymentStatus} disabled={busy} onChange={(e) => setPayment(e.target.value as PaymentStatus)} className="py-2">
              {(['PENDING', 'PAID', 'REFUNDED', 'FAILED'] as PaymentStatus[]).map((s) => (
                <option key={s} value={s}>{titleCase(s)}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Customer</p>
            <p className="mt-2 font-medium">{order.customerName}</p>
            <p className="text-slate-500">{order.customerEmail}</p>
            <p className="text-slate-500">{order.customerPhone}</p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Ship to</p>
            <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">
              {a.fullName}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}{a.state && `, ${a.state}`} {a.postalCode}<br />{a.country}
            </p>
          </div>
        </div>
        {order.notes && <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300"><b>Note:</b> {order.notes}</p>}

        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10">
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 p-4">
                <ProductImage src={i.image} alt={i.productName} className="h-12 w-12 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{i.productName}</p>
                  <p className="text-xs text-slate-500">{[i.color, i.storage].filter(Boolean).join(' · ')} · {formatPrice(i.unitPrice)} × {i.quantity}</p>
                </div>
                <span className="text-sm font-semibold">{formatPrice(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 border-t border-slate-100 bg-slate-50/50 p-4 text-sm dark:border-white/5 dark:bg-white/[0.02]">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Shipping</dt><dd>{order.shippingCost ? formatPrice(order.shippingCost) : 'Free'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{formatPrice(order.tax)}</dd></div>
            <div className="flex justify-between pt-1 font-bold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </div>
      </div>
    </Modal>
  );
}

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = params.get('status') ?? '';
  const page = Number(params.get('page') ?? 1);
  const { data, meta, loading, error, refetch, setData } = useApi<Order[], PageMeta>('/admin/orders', { q, status, page, limit: 15 });
  const [selected, setSelected] = useState<Order | null>(null);

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  return (
    <div>
      <AdminPageHeader title="Orders" description={meta ? `${meta.total} orders` : undefined} />
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/5">
          <Tabs
            value={status}
            onChange={(v) => set('status', v)}
            options={[{ value: '', label: 'All' }, ...(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const).map((s) => ({ value: s, label: titleCase(s) }))]}
          />
          <SearchInput value={q} onChange={(v) => set('q', v)} placeholder="Order #, name or email…" className="w-full lg:max-w-xs" />
        </div>
        {error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : !loading && !data?.length ? (
          <EmptyState icon={<ShoppingCart />} title="No orders found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-white/[0.02]">
                <tr>
                  <th className={th}>Order</th>
                  <th className={th}>Customer</th>
                  <th className={th}>Date</th>
                  <th className={th}>Items</th>
                  <th className={th}>Payment</th>
                  <th className={th}>Status</th>
                  <th className={cn(th, 'text-right')}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {loading
                  ? Array.from({ length: 8 }).map((_, k) => (
                      <tr key={k}><td colSpan={7} className="px-4 py-3"><Skeleton className="h-9" /></td></tr>
                    ))
                  : data!.map((o) => (
                      <tr key={o.id} onClick={() => setSelected(o)} className="cursor-pointer hover:bg-slate-50/60 dark:hover:bg-white/[0.02]">
                        <td className={cn(td, 'font-mono text-xs font-semibold')}>{o.orderNumber}</td>
                        <td className={td}>
                          <p className="font-medium">{o.customerName}</p>
                          <p className="text-xs text-slate-500">{o.customerEmail}</p>
                        </td>
                        <td className={cn(td, 'text-slate-500')}>{formatDate(o.createdAt)}</td>
                        <td className={cn(td, 'text-slate-500')}>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                        <td className={td}>
                          <p className="text-xs">{PAYMENT_LABELS[o.paymentMethod]}</p>
                          <Badge className={cn('mt-1', PAYMENT_STATUS_STYLES[o.paymentStatus])}>{titleCase(o.paymentStatus)}</Badge>
                        </td>
                        <td className={td}><StatusBadge status={o.status} /></td>
                        <td className={cn(td, 'text-right font-semibold')}>{formatPrice(o.total)}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}
        {meta && meta.totalPages > 1 && (
          <div className="border-t border-slate-100 p-4 dark:border-white/5">
            <Pagination page={page} totalPages={meta.totalPages} onChange={(p) => set('page', String(p))} />
          </div>
        )}
      </div>
      <OrderDrawer
        order={selected}
        onClose={() => setSelected(null)}
        onUpdated={(o) => {
          setSelected(o);
          setData((list) => list?.map((x) => (x.id === o.id ? o : x)) ?? null);
        }}
      />
    </div>
  );
}
