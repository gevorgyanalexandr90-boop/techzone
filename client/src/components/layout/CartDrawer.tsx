import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api';
import { formatPrice } from '@/lib/utils';
import { useCart } from '@/store/cart';
import { useConfig } from '@/store/config';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';
import { Modal, ProductImage, QuantityStepper } from '../ui/Misc';

export function CartDrawer() {
  const { cart, drawerOpen, setDrawer, update, remove } = useCart();
  const threshold = useConfig((s) => s.freeShippingThreshold);
  const navigate = useNavigate();
  const remaining = Math.max(0, threshold - cart.subtotal);

  const safe = (fn: () => Promise<void>) => fn().catch((e) => toast.error(errorMessage(e)));

  return (
    <Modal open={drawerOpen} onClose={() => setDrawer(false)} side="right" title={`Your cart (${cart.itemCount})`}>
      {cart.items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag />}
          title="Your cart is empty"
          description="Discover the latest tech and add your favourites here."
          action={
            <Button
              onClick={() => {
                setDrawer(false);
                navigate('/shop');
              }}
            >
              Start shopping
            </Button>
          }
        />
      ) : (
        <div className="flex h-full flex-col">
          <div className="border-b border-slate-100 px-6 py-3 dark:border-white/5">
            {remaining > 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Add <b className="text-ink-900 dark:text-white">{formatPrice(remaining)}</b> more for free shipping
              </p>
            ) : (
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">You’ve unlocked free shipping 🎉</p>
            )}
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <div className="h-full rounded-full bg-electric-500 transition-all" style={{ width: `${Math.min(100, (cart.subtotal / threshold) * 100)}%` }} />
            </div>
          </div>
          <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-6 dark:divide-white/5">
            {cart.items.map((line) => (
              <li key={line.id} className="flex gap-4 py-5">
                <Link to={`/product/${line.product.slug}`} onClick={() => setDrawer(false)}>
                  <ProductImage src={line.product.images[0]} alt={line.product.name} className="h-20 w-20 shrink-0 rounded-xl" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/product/${line.product.slug}`} onClick={() => setDrawer(false)} className="line-clamp-2 text-sm font-semibold hover:text-electric-500">
                      {line.product.name}
                    </Link>
                    <button onClick={() => safe(() => remove(line.id))} className="cursor-pointer p-1 text-slate-400 hover:text-rose-500" aria-label="Remove item">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{[line.color, line.storage].filter(Boolean).join(' · ')}</p>
                  {!line.isAvailable && <p className="mt-1 text-xs font-medium text-rose-500">Only {line.available} available</p>}
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <QuantityStepper size="sm" value={line.quantity} max={Math.min(10, line.product.stock)} onChange={(q) => safe(() => update(line.id, q))} />
                    <span className="text-sm font-bold">{formatPrice(line.lineTotal)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="space-y-3 border-t border-slate-200 px-6 py-5 dark:border-white/10">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-bold">{formatPrice(cart.subtotal)}</span>
            </div>
            <p className="text-xs text-slate-500">Shipping and taxes calculated at checkout.</p>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setDrawer(false);
                  navigate('/cart');
                }}
              >
                View cart
              </Button>
              <Button
                onClick={() => {
                  setDrawer(false);
                  navigate('/checkout');
                }}
              >
                Checkout
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
