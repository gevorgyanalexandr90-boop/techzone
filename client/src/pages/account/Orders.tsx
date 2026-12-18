import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ChevronRight, Package } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Badge, EmptyState, ErrorState, PageLoader, Skeleton } from '@/components/ui/Feedback';
import { ConfirmDialog, Pagination, ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, errorMessage } from '@/lib/api';
import type { Order, OrderStatus, PageMeta } from '@/lib/types';
import { cn, formatDate, formatPrice, PAYMENT_LABELS, PAYMENT_STATUS_STYLES, STATUS_STYLES, titleCase } from '@/lib/utils';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge className={STATUS_STYLES[status]}>{titleCase(status)}</Badge>;
}

export function OrderHistory() {
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, refetch } = useApi<Order[], PageMeta>('/orders', { page, limit: 8 });

  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!loading && !data?.length)
    return (
      <EmptyState
        className="card"
        icon={<Package />}
        title="No orders yet"
        description="When you place an order it will show up here."
        action={
          <Link to="/shop">
            <Button>Start shopping</Button>
          </Link>
        }
      />
    );

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Order history</h2>
      {loading
        ? [0, 1, 2].map((k) => <Skeleton key={k} className="h-28 rounded-2xl" />)
        : data!.map((o) => (
            <Link key={o.id} to={`/account/orders/${o.id}`} className="card group flex flex-col gap-4 p-5 transition hover:border-electric-500/40 sm:flex-row sm:items-center">
              <div className="flex -space-x-3">
                {o.items.slice(0, 3).map((i) => (
                  <ProductImage key={i.id} src={i.image} alt={i.productName} className="h-14 w-14 rounded-xl ring-2 ring-white dark:ring-ink-900" />
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{o.orderNumber}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.quantity, 0)} items
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-lg font-bold">{formatPrice(o.total)}</span>
                <ChevronRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
      {meta && <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />}
    </div>
  );
}

const STEPS: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export function OrderDetail() {
  const { id } = useParams();
  const { data: order, loading, error, refetch, setData } = useApi<Order>(`/orders/${id}`);
  const [confirm, setConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  if (loading) return <PageLoader />;
  if (error || !order) return <ErrorState message={error ?? 'Order not found'} onRetry={refetch} />;

  const cancel = async () => {
    setCancelling(true);
    try {
      const res = await api.post<Order>(`/orders/${order.id}/cancel`);
      setData(res.data);
      toast.success('Order cancelled');
      setConfirm(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setCancelling(false);
    }
  };

  const current = STEPS.indexOf(order.status);
  const a = order.shippingAddress;

  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-electric-500">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-mono text-xl font-bold">{order.orderNumber}</h2>
          <p className="text-sm text-slate-500">Placed {formatDate(order.createdAt, { dateStyle: 'long', timeStyle: 'short' })}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          {['PENDING', 'PROCESSING'].includes(order.status) && (
            <Button variant="outline" size="sm" onClick={() => setConfirm(true)} className="text-rose-600">
              Cancel order
            </Button>
          )}
        </div>
      </div>

      {order.status !== 'CANCELLED' ? (
        <div className="card p-6">
          <ol className="grid grid-cols-4">
            {STEPS.map((s, k) => (
              <li key={s} className="relative flex flex-col items-center text-center">
                {k > 0 && <span className={cn('absolute top-4 right-1/2 h-0.5 w-full', k <= current ? 'bg-electric-500' : 'bg-slate-200 dark:bg-white/10')} />}
                <span className={cn('relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold', k <= current ? 'bg-electric-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-white/10')}>
                  {k < current ? <Check className="h-4 w-4" /> : k + 1}
                </span>
                <span className={cn('mt-2 text-xs font-medium', k <= current ? 'text-ink-900 dark:text-white' : 'text-slate-400')}>{titleCase(s)}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="rounded-2xl bg-rose-500/10 p-4 text-sm font-medium text-rose-600 dark:text-rose-400">This order was cancelled. Any payment made will be refunded to the original method.</p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-2">
          <ul className="divide-y divide-slate-100 dark:divide-white/5">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-4 p-5">
                <ProductImage src={i.image} alt={i.productName} className="h-16 w-16 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{i.productName}</p>
                  <p className="text-xs text-slate-500">
                    {[i.color, i.storage].filter(Boolean).join(' · ')} · {formatPrice(i.unitPrice)} × {i.quantity}
                  </p>
                </div>
                <span className="font-semibold">{formatPrice(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-slate-100 p-5 text-sm dark:border-white/5">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Shipping</dt><dd>{order.shippingCost ? formatPrice(order.shippingCost) : 'Free'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd>{formatPrice(order.tax)}</dd></div>
            <div className="flex justify-between pt-2 text-base font-bold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </div>
        <div className="space-y-6">
          <div className="card p-5 text-sm">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Delivery address</p>
            <p className="mt-2 leading-relaxed">
              {a.fullName}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}{a.state && `, ${a.state}`} {a.postalCode}<br />{a.country}<br />{a.phone}
            </p>
          </div>
          <div className="card p-5 text-sm">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Payment</p>
            <p className="mt-2">{PAYMENT_LABELS[order.paymentMethod]}</p>
            <Badge className={cn('mt-2', PAYMENT_STATUS_STYLES[order.paymentStatus])}>{titleCase(order.paymentStatus)}</Badge>
          </div>
          {order.notes && (
            <div className="card p-5 text-sm">
              <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Notes</p>
              <p className="mt-2 text-slate-600 dark:text-slate-400">{order.notes}</p>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={cancel}
        loading={cancelling}
        title="Cancel this order?"
        message="Items will be returned to stock and you won't be charged. This can't be undone."
        confirmLabel="Yes, cancel order"
      />
    </div>
  );
}
