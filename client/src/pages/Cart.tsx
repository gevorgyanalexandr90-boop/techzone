import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { ProductImage, QuantityStepper } from '@/components/ui/Misc';
import { errorMessage } from '@/lib/api';
import type { Cart as TCart } from '@/lib/types';
import { formatPrice } from '@/lib/utils';
import { useCart } from '@/store/cart';
import { useConfig } from '@/store/config';

export function OrderSummary({ cart, children }: { cart: Pick<TCart, 'subtotal' | 'shippingCost' | 'tax' | 'total' | 'itemCount'>; children?: React.ReactNode }) {
  const { freeShippingThreshold, taxRate } = useConfig();
  return (
    <div className="card p-6">
      <h2 className="text-lg font-semibold">Order summary</h2>
      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-500">Subtotal ({cart.itemCount} items)</dt>
          <dd className="font-medium">{formatPrice(cart.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-500">Shipping</dt>
          <dd className="font-medium">{cart.shippingCost === 0 ? <span className="text-emerald-600 dark:text-emerald-400">Free</span> : formatPrice(cart.shippingCost)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-500">Estimated tax ({Math.round(taxRate * 100)}%)</dt>
          <dd className="font-medium">{formatPrice(cart.tax)}</dd>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-4 text-base dark:border-white/10">
          <dt className="font-semibold">Total</dt>
          <dd className="font-display text-xl font-bold">{formatPrice(cart.total)}</dd>
        </div>
      </dl>
      {cart.shippingCost > 0 && (
        <p className="mt-4 rounded-xl bg-electric-500/10 px-3 py-2.5 text-xs text-electric-700 dark:text-electric-300">
          Add {formatPrice(freeShippingThreshold - cart.subtotal)} more to get free shipping.
        </p>
      )}
      {children}
    </div>
  );
}

export default function CartPage() {
  const { cart, update, remove, clear } = useCart();
  const navigate = useNavigate();
  const safe = (fn: () => Promise<void>) => fn().catch((e) => toast.error(errorMessage(e)));
  const blocked = cart.items.some((l) => !l.isAvailable);

  if (!cart.items.length)
    return (
      <div className="container-tz py-16">
        <EmptyState icon={<ShoppingBag />} title="Your cart is empty" description="Looks like you haven't added anything yet. Explore our latest tech." action={<Button onClick={() => navigate('/shop')}>Continue shopping</Button>} />
      </div>
    );

  return (
    <div className="container-tz py-10">
      <div className="mb-8 flex items-end justify-between">
        <h1 className="text-3xl font-bold">Shopping cart</h1>
        <button onClick={() => safe(clear)} className="cursor-pointer text-sm font-medium text-slate-500 hover:text-rose-500">
          Clear cart
        </button>
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="card divide-y divide-slate-100 dark:divide-white/5">
          {cart.items.map((line) => (
            <li key={line.id} className="flex gap-4 p-5 sm:gap-6">
              <Link to={`/product/${line.product.slug}`}>
                <ProductImage src={line.product.images[0]} alt={line.product.name} className="h-24 w-24 shrink-0 rounded-2xl sm:h-28 sm:w-28" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wider text-electric-600 uppercase dark:text-electric-400">{line.product.brand?.name}</p>
                    <Link to={`/product/${line.product.slug}`} className="font-semibold hover:text-electric-500">
                      {line.product.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-slate-500">{[line.color, line.storage].filter(Boolean).join(' · ')}</p>
                    <p className="mt-1 text-sm text-slate-500">{formatPrice(line.unitPrice)} each</p>
                  </div>
                  <p className="shrink-0 font-display font-bold">{formatPrice(line.lineTotal)}</p>
                </div>
                {!line.isAvailable && <p className="mt-2 text-sm font-medium text-rose-500">{line.available === 0 ? 'This item is no longer available' : `Only ${line.available} left — please reduce the quantity`}</p>}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <QuantityStepper size="sm" value={line.quantity} max={Math.max(1, Math.min(10, line.product.stock))} onChange={(q) => safe(() => update(line.id, q))} />
                  <button onClick={() => safe(() => remove(line.id))} className="flex cursor-pointer items-center gap-1.5 text-sm text-slate-500 hover:text-rose-500">
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary cart={cart}>
            <Button size="lg" className="mt-6 w-full" disabled={blocked} onClick={() => navigate('/checkout')}>
              Proceed to checkout <ArrowRight className="h-4 w-4" />
            </Button>
            {blocked && <p className="mt-2 text-center text-xs text-rose-500">Resolve stock issues above to continue.</p>}
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5" /> Secure checkout
            </p>
            <Link to="/shop" className="mt-3 block text-center text-sm font-medium text-electric-600 hover:underline dark:text-electric-400">
              Continue shopping
            </Link>
          </OrderSummary>
        </div>
      </div>
    </div>
  );
}
