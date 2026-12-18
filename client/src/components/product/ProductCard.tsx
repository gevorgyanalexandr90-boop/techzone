import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api';
import type { Product } from '@/lib/types';
import { cn, formatPrice } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';
import { Skeleton } from '../ui/Feedback';
import { ProductImage } from '../ui/Misc';
import { Rating } from '../ui/Rating';

const CATEGORY_ICON: Record<string, string> = {
  smartphones: 'Smartphone',
  laptops: 'Laptop',
  tablets: 'Tablet',
  smartwatches: 'Watch',
  headphones: 'Headphones',
  'gaming-consoles': 'Gamepad2',
  'tvs-monitors': 'Monitor',
  accessories: 'Keyboard',
  'smart-home': 'House',
};
export const iconForCategory = (slug?: string) => (slug ? CATEGORY_ICON[slug] : undefined);

/** Toggle wishlist; sends guests to sign in. */
export function useWishlistToggle() {
  const token = useAuth((s) => s.token);
  const toggle = useWishlist((s) => s.toggle);
  const navigate = useNavigate();
  const location = useLocation();
  return async (product: Pick<Product, 'id' | 'name'>) => {
    if (!token) {
      toast.info('Sign in to save items to your wishlist');
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    try {
      const added = await toggle(product.id);
      toast.success(added ? `Saved ${product.name} to wishlist` : 'Removed from wishlist');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
}

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const inWishlist = useWishlist((s) => s.ids.has(product.id));
  const add = useCart((s) => s.add);
  const setDrawer = useCart((s) => s.setDrawer);
  const toggleWishlist = useWishlistToggle();
  const [adding, setAdding] = useState(false);
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= product.lowStockAlert;

  const quickAdd = async () => {
    setAdding(true);
    try {
      await add(product, 1);
      toast.success(`${product.name} added to cart`, { action: { label: 'View cart', onClick: () => setDrawer(true) } });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: Math.min(index, 8) * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-electric-500/30 hover:shadow-[0_24px_48px_-24px_rgb(10_15_28/0.35)] dark:border-white/[0.07] dark:bg-ink-900 dark:hover:border-electric-500/40 dark:hover:shadow-[0_24px_48px_-20px_rgb(47_123_255/0.35)]"
    >
      <Link to={`/product/${product.slug}`} className="relative block aspect-[4/3.4] overflow-hidden" aria-label={product.name}>
        <ProductImage
          src={product.images[0]}
          alt={product.name}
          icon={iconForCategory(product.category?.slug)}
          className="h-full w-full transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.discountPercent > 0 && (
            <span className="rounded-full bg-electric-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">-{product.discountPercent}%</span>
          )}
          {outOfStock && <span className="rounded-full bg-ink-950/85 px-2.5 py-1 text-[11px] font-bold text-white">Sold out</span>}
          {lowStock && <span className="rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white">Only {product.stock} left</span>}
        </div>
      </Link>

      <button
        onClick={() => toggleWishlist(product)}
        aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={inWishlist}
        className={cn(
          'absolute top-3 right-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full backdrop-blur-md transition',
          inWishlist ? 'bg-rose-500 text-white' : 'bg-white/85 text-ink-900 hover:bg-white dark:bg-ink-950/70 dark:text-white',
        )}
      >
        <Heart className={cn('h-4 w-4', inWishlist && 'fill-current')} />
      </button>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-electric-600 uppercase dark:text-electric-400">{product.brand?.name}</p>
        <Link to={`/product/${product.slug}`} className="mt-1 line-clamp-2 font-display text-[15px] leading-snug font-semibold hover:text-electric-600 dark:hover:text-electric-400">
          {product.name}
        </Link>
        <div className="mt-2 flex items-center gap-1.5">
          <Rating value={product.ratingAvg} size={13} />
          <span className="text-xs text-slate-500">({product.ratingCount})</span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <p className="font-display text-lg font-bold">{formatPrice(product.price)}</p>
            {product.compareAtPrice && <p className="text-xs text-slate-400 line-through">{formatPrice(product.compareAtPrice)}</p>}
          </div>
          <button
            onClick={quickAdd}
            disabled={outOfStock || adding}
            aria-label={`Add ${product.name} to cart`}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-ink-950 text-white transition hover:bg-electric-500 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-ink-950 dark:hover:bg-electric-500 dark:hover:text-white"
          >
            <ShoppingBag className={cn('h-4 w-4', adding && 'animate-pulse')} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/[0.07]">
      <Skeleton className="aspect-[4/3.4] rounded-none" />
      <div className="space-y-2.5 p-5">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-4 h-6 w-20" />
      </div>
    </div>
  );
}

export function ProductGrid({ products, loading, count = 8, className }: { products?: Product[] | null; loading?: boolean; count?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4', className)}>
      {loading ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />) : products?.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
    </div>
  );
}
