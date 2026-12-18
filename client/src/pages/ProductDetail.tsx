import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Check, ChevronRight, Heart, PackageCheck, RotateCcw, Share2, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { ProductCard, iconForCategory, useWishlistToggle } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input, Textarea } from '@/components/ui/Field';
import { Pagination, ProductImage, QuantityStepper } from '@/components/ui/Misc';
import { Rating, RatingInput } from '@/components/ui/Rating';
import { useApi } from '@/hooks/useApi';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { PageMeta, ProductDetail as TProduct, Review } from '@/lib/types';
import { cn, formatDate, formatPrice } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useWishlist } from '@/store/wishlist';

type ReviewMeta = PageMeta & { distribution: Record<number, number> };

function Reviews({ product, onChanged }: { product: TProduct; onChanged: () => void }) {
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, refetch } = useApi<Review[], ReviewMeta>(`/products/${product.id}/reviews`, { page, limit: 5 });
  const user = useAuth((s) => s.user);
  const location = useLocation();
  const [form, setForm] = useState({ rating: 0, title: '', comment: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.rating) errs.rating = 'Please select a rating';
    if (form.title.trim().length < 3) errs.title = 'Title must be at least 3 characters';
    if (form.comment.trim().length < 10) errs.comment = 'Review must be at least 10 characters';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await api.post(`/products/${product.id}/reviews`, form);
      toast.success('Thanks for your review!');
      setForm({ rating: 0, title: '', comment: '' });
      setShowForm(false);
      setPage(1);
      refetch();
      onChanged();
    } catch (err) {
      if (err instanceof ApiError && err.errors) setErrors(err.errors);
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const total = meta?.total ?? 0;
  return (
    <section id="reviews" className="mt-20 scroll-mt-24">
      <h2 className="text-2xl font-bold">Customer reviews</h2>
      <div className="mt-8 grid gap-10 lg:grid-cols-[320px_1fr]">
        <div>
          <div className="card p-6">
            <div className="flex items-end gap-3">
              <span className="font-display text-5xl font-bold">{product.ratingAvg.toFixed(1)}</span>
              <div className="pb-1.5">
                <Rating value={product.ratingAvg} size={16} />
                <p className="mt-1 text-xs text-slate-500">Based on {product.ratingCount} reviews</p>
              </div>
            </div>
            <div className="mt-6 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const n = meta?.distribution[star] ?? 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-6 text-slate-500">{star}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                      <div className="h-full rounded-full bg-amber-400" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
                    </div>
                    <span className="w-6 text-right text-slate-500">{n}</span>
                  </div>
                );
              })}
            </div>
            {user ? (
              <Button variant="outline" className="mt-6 w-full" onClick={() => setShowForm((s) => !s)}>
                {showForm ? 'Cancel' : 'Write a review'}
              </Button>
            ) : (
              <Link to="/login" state={{ from: location.pathname }} className="mt-6 block">
                <Button variant="outline" className="w-full">
                  Sign in to write a review
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div>
          <AnimatePresence>
            {showForm && (
              <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} onSubmit={submit} className="mb-8 overflow-hidden" noValidate>
                <div className="card space-y-4 p-6">
                  <div>
                    <p className="label">Your rating</p>
                    <RatingInput value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
                    {errors.rating && <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.rating}</p>}
                  </div>
                  <Input label="Title" name="title" value={form.title} maxLength={100} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} error={errors.title} placeholder="Sum it up in a few words" />
                  <Textarea label="Review" name="comment" value={form.comment} maxLength={2000} onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))} error={errors.comment} placeholder="What did you like or dislike?" rows={4} />
                  <Button type="submit" loading={submitting}>
                    Submit review
                  </Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {error ? (
            <ErrorState message={error} onRetry={refetch} />
          ) : loading ? (
            <div className="space-y-4">
              {[0, 1, 2].map((k) => (
                <Skeleton key={k} className="h-28 rounded-2xl" />
              ))}
            </div>
          ) : !data?.length ? (
            <EmptyState title="No reviews yet" description="Be the first to share your thoughts on this product." className="card" />
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-white/[0.07]">
              {data.map((r) => (
                <li key={r.id} className="py-6 first:pt-0">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-electric-500 to-navy-800 text-sm font-bold text-white">{r.user.name[0]}</span>
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-semibold">
                          {r.user.name}
                          {r.verified && (
                            <span className="flex items-center gap-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              <BadgeCheck className="h-3.5 w-3.5" /> Verified purchase
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{formatDate(r.createdAt)}</p>
                      </div>
                    </div>
                    <Rating value={r.rating} />
                  </div>
                  <p className="mt-4 font-semibold">{r.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{r.comment}</p>
                </li>
              ))}
            </ul>
          )}
          {meta && meta.totalPages > 1 && (
            <div className="mt-6">
              <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: product, loading, error, refetch } = useApi<TProduct>(`/products/${slug}`);
  const [activeImg, setActiveImg] = useState(0);
  const [color, setColor] = useState('');
  const [storage, setStorage] = useState('');
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState<'specs' | 'description'>('specs');
  const add = useCart((s) => s.add);
  const setDrawer = useCart((s) => s.setDrawer);
  const toggleWishlist = useWishlistToggle();
  const inWishlist = useWishlist((s) => (product ? s.ids.has(product.id) : false));

  useEffect(() => {
    if (!product) return;
    setActiveImg(0);
    setQty(1);
    setColor(product.colors[0]?.name ?? '');
    setStorage(product.storageOptions[0]?.label ?? '');
    document.title = `${product.name} — TECHZONE`;
    return () => {
      document.title = 'TECHZONE — Premium Electronics Store';
    };
  }, [product]);

  if (error) return <ErrorState message={error} onRetry={refetch} className="min-h-[60vh]" />;
  if (loading || !product)
    return (
      <div className="container-tz grid gap-12 py-10 lg:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
    );

  const delta = product.storageOptions.find((o) => o.label === storage)?.priceDelta ?? 0;
  const price = product.price + delta;
  const compare = product.compareAtPrice ? product.compareAtPrice + delta : null;
  const outOfStock = product.stock <= 0;
  const icon = iconForCategory(product.category?.slug);

  const addToCart = async (buyNow = false) => {
    setAdding(true);
    try {
      await add(product, qty, color, storage);
      if (buyNow) setDrawer(true);
      else toast.success(`${product.name} added to cart`, { action: { label: 'View cart', onClick: () => setDrawer(true) } });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setAdding(false);
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard');
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="container-tz py-8">
      <nav className="mb-8 flex items-center gap-1.5 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-electric-500">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to={`/shop?category=${product.category?.slug}`} className="hover:text-electric-500">{product.category?.name}</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate text-ink-900 dark:text-slate-200">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Gallery */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-[2rem] border border-slate-200/80 dark:border-white/[0.07]">
            <AnimatePresence mode="wait">
              <motion.div key={activeImg} initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="h-full w-full">
                <ProductImage src={product.images[activeImg]} alt={`${product.name} — image ${activeImg + 1}`} icon={icon} className="h-full w-full" eager />
              </motion.div>
            </AnimatePresence>
            {product.discountPercent > 0 && <span className="absolute top-5 left-5 rounded-full bg-electric-500 px-3 py-1.5 text-sm font-bold text-white shadow-lg">-{product.discountPercent}%</span>}
          </div>
          {product.images.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
              {product.images.map((src, k) => (
                <button
                  key={src + k}
                  onClick={() => setActiveImg(k)}
                  aria-label={`View image ${k + 1}`}
                  className={cn('aspect-square cursor-pointer overflow-hidden rounded-2xl border-2 transition', k === activeImg ? 'border-electric-500' : 'border-transparent opacity-70 hover:opacity-100')}
                >
                  <ProductImage src={src} alt="" icon={icon} className="h-full w-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <Link to={`/shop?brand=${product.brand?.slug}`} className="text-xs font-bold tracking-[0.2em] text-electric-600 uppercase hover:underline dark:text-electric-400">
            {product.brand?.name}
          </Link>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{product.name}</h1>
          <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-electric-500">
            <Rating value={product.ratingAvg} size={16} />
            {product.ratingAvg.toFixed(1)} · {product.ratingCount} reviews
          </a>

          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-4xl font-bold">{formatPrice(price)}</span>
            {compare && <span className="text-xl text-slate-400 line-through">{formatPrice(compare)}</span>}
            {product.discountPercent > 0 && compare && (
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                You save {formatPrice(compare - price)} ({product.discountPercent}%)
              </span>
            )}
          </div>

          {product.shortDesc && <p className="mt-5 leading-relaxed text-slate-600 dark:text-slate-400">{product.shortDesc}</p>}

          <div className="mt-5">
            {outOfStock ? (
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-rose-500">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Out of stock
              </span>
            ) : product.stock <= product.lowStockAlert ? (
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" /> Only {product.stock} left in stock — order soon
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> In stock · ships within 24 hours
              </span>
            )}
          </div>

          {product.colors.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-sm font-semibold">
                Color: <span className="font-normal text-slate-500">{color}</span>
              </p>
              <div className="flex flex-wrap gap-3">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setColor(c.name)}
                    title={c.name}
                    aria-label={c.name}
                    aria-pressed={color === c.name}
                    className={cn('relative h-10 w-10 cursor-pointer rounded-full ring-offset-2 ring-offset-white transition dark:ring-offset-ink-950', color === c.name ? 'ring-2 ring-electric-500' : 'ring-1 ring-slate-300 hover:ring-slate-400 dark:ring-white/20')}
                    style={{ backgroundColor: c.hex }}
                  >
                    {color === c.name && <Check className={cn('absolute inset-0 m-auto h-4 w-4', isLight(c.hex) ? 'text-ink-900' : 'text-white')} />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.storageOptions.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-sm font-semibold">Option</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {product.storageOptions.map((o) => (
                  <button
                    key={o.label}
                    onClick={() => setStorage(o.label)}
                    aria-pressed={storage === o.label}
                    className={cn('cursor-pointer rounded-xl border-2 px-3 py-3 text-left transition', storage === o.label ? 'border-electric-500 bg-electric-500/5' : 'border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20')}
                  >
                    <span className="block text-sm font-semibold">{o.label}</span>
                    <span className="text-xs text-slate-500">{formatPrice(product.price + o.priceDelta)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <QuantityStepper value={qty} onChange={setQty} max={Math.max(1, Math.min(10, product.stock))} disabled={outOfStock} />
            <Button size="lg" className="flex-1" onClick={() => addToCart(false)} loading={adding} disabled={outOfStock}>
              <ShoppingBag className="h-5 w-5" /> {outOfStock ? 'Out of stock' : 'Add to cart'}
            </Button>
            <Button size="lg" variant="outline" onClick={() => toggleWishlist(product)} aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'} className={cn('px-4', inWishlist && 'border-rose-500 text-rose-500')}>
              <Heart className={cn('h-5 w-5', inWishlist && 'fill-current')} />
            </Button>
            <Button size="lg" variant="outline" onClick={share} aria-label="Share" className="px-4">
              <Share2 className="h-5 w-5" />
            </Button>
          </div>
          {!outOfStock && (
            <Button size="lg" variant="dark" className="mt-3 w-full" onClick={() => addToCart(true)} disabled={adding}>
              Buy now
            </Button>
          )}

          <div className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 p-5 sm:grid-cols-3 dark:border-white/[0.07]">
            {[
              { icon: Truck, t: 'Free delivery', s: 'Orders over $99' },
              { icon: RotateCcw, t: '30-day returns', s: 'Free & easy' },
              { icon: ShieldCheck, t: '2-year warranty', s: 'Full coverage' },
            ].map(({ icon: I, t, s }) => (
              <div key={t} className="flex items-center gap-3">
                <I className="h-5 w-5 text-electric-500" />
                <div>
                  <p className="text-sm font-semibold">{t}</p>
                  <p className="text-xs text-slate-500">{s}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <div className="flex gap-6 border-b border-slate-200 dark:border-white/[0.07]">
              {(['specs', 'description'] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} className={cn('relative cursor-pointer pb-3 text-sm font-semibold capitalize transition', tab === t ? 'text-ink-900 dark:text-white' : 'text-slate-500 hover:text-ink-900 dark:hover:text-white')}>
                  {t === 'specs' ? 'Specifications' : 'Description'}
                  {tab === t && <motion.span layoutId="pd-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-electric-500" />}
                </button>
              ))}
            </div>
            {tab === 'specs' ? (
              <dl className="divide-y divide-slate-100 dark:divide-white/5">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[140px_1fr] gap-4 py-3.5 text-sm sm:grid-cols-[180px_1fr]">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
                <div className="grid grid-cols-[140px_1fr] gap-4 py-3.5 text-sm sm:grid-cols-[180px_1fr]">
                  <dt className="text-slate-500">SKU</dt>
                  <dd className="font-mono text-xs font-medium">{product.sku}</dd>
                </div>
              </dl>
            ) : (
              <p className="pt-5 leading-relaxed whitespace-pre-line text-slate-600 dark:text-slate-400">{product.description}</p>
            )}
          </div>
          <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
            <PackageCheck className="h-4 w-4" /> {product.soldCount} sold
          </p>
        </div>
      </div>

      <Reviews product={product} onChanged={refetch} />

      {product.related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-8 text-2xl font-bold">You may also like</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {product.related.slice(0, 4).map((p, k) => (
              <ProductCard key={p.id} product={p} index={k} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}
