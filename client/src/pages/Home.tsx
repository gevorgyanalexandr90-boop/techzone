import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, Quote, Sparkles, Zap } from 'lucide-react';
import { ProductGrid, iconForCategory } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { CategoryIcon, ProductImage } from '@/components/ui/Misc';
import { Rating } from '@/components/ui/Rating';
import { useApi } from '@/hooks/useApi';
import type { Brand, Category, Product, Review } from '@/lib/types';
import { cn, formatDate, formatPrice } from '@/lib/utils';

function SectionHeader({ eyebrow, title, to, linkLabel = 'View all' }: { eyebrow?: string; title: string; to?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold tracking-[0.2em] text-electric-600 uppercase dark:text-electric-400">{eyebrow}</p>}
        <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      </div>
      {to && (
        <Link to={to} className="group flex shrink-0 items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-electric-600 dark:text-slate-300 dark:hover:text-electric-400">
          {linkLabel} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function ProductSection({ eyebrow, title, to, query }: { eyebrow: string; title: string; to: string; query: Record<string, string | number | boolean> }) {
  const { data, loading, error, refetch } = useApi<Product[]>('/products', { limit: 4, ...query });
  return (
    <section className="container-tz py-14">
      <SectionHeader eyebrow={eyebrow} title={title} to={to} />
      {error ? <ErrorState message={error} onRetry={refetch} /> : <ProductGrid products={data} loading={loading} count={4} />}
    </section>
  );
}

// ---------------- Hero ----------------
function Hero() {
  const { data: slides, loading } = useApi<Product[]>('/products', { featured: true, sort: 'popular', limit: 4 });
  const [i, setI] = useState(0);
  const count = slides?.length ?? 0;

  useEffect(() => {
    if (count < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % count), 6500);
    return () => clearInterval(t);
  }, [count]);

  const p = slides?.[i];

  return (
    <section className="relative overflow-hidden bg-ink-950 text-white">
      <div className="grid-bg absolute inset-0 opacity-60" />
      <div className="absolute -top-40 -right-40 h-[520px] w-[520px] rounded-full bg-electric-500/30 blur-[120px]" />
      <div className="absolute -bottom-48 -left-24 h-[420px] w-[420px] rounded-full bg-navy-800/70 blur-[100px]" />

      <div className="container-tz relative grid min-h-[600px] items-center gap-10 py-16 lg:grid-cols-2 lg:py-20">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-electric-300 backdrop-blur"
          >
            <Sparkles className="h-3.5 w-3.5" /> The 2026 collection has landed
          </motion.span>

          <AnimatePresence mode="wait">
            {loading || !p ? (
              <div key="sk" className="mt-6 space-y-4">
                <Skeleton className="h-14 w-4/5 !bg-white/10" />
                <Skeleton className="h-14 w-3/5 !bg-white/10" />
                <Skeleton className="h-5 w-2/3 !bg-white/10" />
              </div>
            ) : (
              <motion.div key={p.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
                <p className="mt-6 text-sm font-semibold tracking-[0.2em] text-slate-400 uppercase">{p.brand?.name}</p>
                <h1 className="mt-3 text-4xl leading-[1.05] font-extrabold sm:text-5xl lg:text-6xl">
                  {p.name.split(' ').slice(0, -1).join(' ')} <span className="text-gradient">{p.name.split(' ').slice(-1)}</span>
                </h1>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-300">{p.shortDesc}</p>
                <div className="mt-6 flex items-baseline gap-3">
                  <span className="font-display text-3xl font-bold">{formatPrice(p.price)}</span>
                  {p.compareAtPrice && <span className="text-lg text-slate-500 line-through">{formatPrice(p.compareAtPrice)}</span>}
                  {p.discountPercent > 0 && <span className="rounded-full bg-electric-500 px-2.5 py-1 text-xs font-bold">Save {p.discountPercent}%</span>}
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to={`/product/${p.slug}`}>
                    <Button size="lg">
                      Shop now <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/shop">
                    <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                      Explore all products
                    </Button>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {count > 1 && (
            <div className="mt-10 flex items-center gap-4">
              <div className="flex gap-2">
                {slides!.map((s, k) => (
                  <button key={s.id} onClick={() => setI(k)} aria-label={`Show ${s.name}`} className="relative h-1.5 w-10 cursor-pointer overflow-hidden rounded-full bg-white/15">
                    {k === i && <motion.span layoutId="hero-dot" className="absolute inset-0 bg-electric-400" />}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                <button onClick={() => setI((x) => (x - 1 + count) % count)} className="cursor-pointer rounded-full p-2 hover:bg-white/10" aria-label="Previous slide">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button onClick={() => setI((x) => (x + 1) % count)} className="cursor-pointer rounded-full p-2 hover:bg-white/10" aria-label="Next slide">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[520px]">
          <div className="absolute inset-6 rounded-full border border-white/10" />
          <div className="absolute inset-16 rounded-full border border-electric-500/20" />
          <AnimatePresence mode="wait">
            {p && (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, scale: 0.92, rotate: -3 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-10 overflow-hidden rounded-[2.5rem] shadow-[0_40px_120px_-30px_rgb(47_123_255/0.6)] ring-1 ring-white/10"
              >
                <ProductImage src={p.images[0]} alt={p.name} icon={iconForCategory(p.category?.slug)} className="h-full w-full" eager />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/60 via-transparent to-transparent" />
              </motion.div>
            )}
          </AnimatePresence>
          {p && (
            <motion.div
              key={`badge-${p.id}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35 }}
              className="absolute right-0 bottom-14 flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-900/80 px-4 py-3 backdrop-blur-xl sm:-right-4"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric-500">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <Rating value={p.ratingAvg} size={12} />
                <p className="mt-0.5 text-xs text-slate-300">{p.ratingCount} verified reviews</p>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------------- Categories ----------------
function Categories() {
  const { data, loading } = useApi<Category[]>('/categories');
  return (
    <section className="container-tz py-16">
      <SectionHeader eyebrow="Browse" title="Shop by category" to="/shop" linkLabel="All products" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {loading
          ? Array.from({ length: 9 }).map((_, k) => <Skeleton key={k} className="h-36 rounded-3xl" />)
          : data?.map((c, k) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.04 }} className={cn(k === 0 && 'col-span-2 row-span-2 sm:col-span-1 lg:col-span-1')}>
                <Link
                  to={`/shop?category=${c.slug}`}
                  className="group relative flex h-full min-h-36 flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-50 p-5 transition hover:-translate-y-1 hover:border-electric-500/40 hover:shadow-glow dark:border-white/[0.07] dark:bg-ink-900"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-electric-600 shadow-sm transition group-hover:bg-electric-500 group-hover:text-white dark:bg-white/5 dark:text-electric-400">
                    <CategoryIcon name={c.icon} className="h-6 w-6" />
                  </span>
                  <div className="mt-6">
                    <p className="font-display font-semibold">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.productCount} products</p>
                  </div>
                  <ArrowRight className="absolute top-5 right-5 h-4 w-4 -translate-x-1 text-slate-400 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              </motion.div>
            ))}
      </div>
    </section>
  );
}

// ---------------- Promo banners ----------------
function PromoBanners() {
  return (
    <section className="container-tz grid gap-4 py-6 md:grid-cols-2">
      <Link to="/shop?onSale=true" className="group relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-electric-600 via-electric-500 to-sky-400 p-8 text-white sm:p-10">
        <div className="absolute -right-10 -bottom-16 h-64 w-64 rounded-full bg-white/15 blur-2xl transition group-hover:scale-110" />
        <p className="text-xs font-bold tracking-[0.2em] uppercase opacity-80">Limited time</p>
        <h3 className="mt-3 max-w-xs text-3xl font-extrabold">Winter Tech Sale — up to 25% off</h3>
        <p className="mt-3 max-w-sm text-sm opacity-90">Flagship phones, OLED TVs and premium audio at the best prices of the season.</p>
        <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-electric-600">
          Shop deals <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </span>
      </Link>
      <Link to="/shop?category=gaming-consoles" className="group relative overflow-hidden rounded-[2rem] bg-ink-950 p-8 text-white ring-1 ring-white/10 sm:p-10 dark:bg-ink-900">
        <div className="grid-bg absolute inset-0 opacity-50" />
        <div className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-electric-500/40 blur-3xl transition group-hover:scale-110" />
        <p className="relative text-xs font-bold tracking-[0.2em] text-electric-300 uppercase">Level up</p>
        <h3 className="relative mt-3 max-w-xs text-3xl font-extrabold">Next-gen gaming is here</h3>
        <p className="relative mt-3 max-w-sm text-sm text-slate-300">PS5 Pro, Switch 2, Steam Deck OLED and more — in stock and ready to ship.</p>
        <span className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-electric-500 px-5 py-2.5 text-sm font-semibold">
          Explore gaming <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </span>
      </Link>
    </section>
  );
}

// ---------------- Brands ----------------
function Brands() {
  const { data } = useApi<Brand[]>('/brands');
  if (!data?.length) return null;
  const list = data.filter((b) => (b.productCount ?? 0) > 0);
  return (
    <section className="border-y border-slate-200 py-12 dark:border-white/[0.06]">
      <div className="container-tz">
        <p className="mb-8 text-center text-xs font-bold tracking-[0.2em] text-slate-400 uppercase">Popular brands</p>
        <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <motion.div className="flex w-max gap-4" animate={{ x: ['0%', '-50%'] }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}>
            {[...list, ...list].map((b, k) => (
              <Link
                key={`${b.id}-${k}`}
                to={`/shop?brand=${b.slug}`}
                className="flex h-16 min-w-44 items-center justify-center rounded-2xl border border-slate-200 px-8 font-display text-lg font-bold text-slate-500 transition hover:border-electric-500/40 hover:text-ink-900 dark:border-white/[0.07] dark:text-slate-400 dark:hover:text-white"
              >
                {b.name}
              </Link>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ---------------- Reviews ----------------
function Testimonials() {
  const { data, loading } = useApi<Review[]>('/reviews/recent', { limit: 6 });
  return (
    <section className="container-tz py-16">
      <SectionHeader eyebrow="Loved by customers" title="What our customers say" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 3 }).map((_, k) => <Skeleton key={k} className="h-56 rounded-3xl" />)
          : data?.map((r, k) => (
              <motion.figure
                key={r.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: k * 0.06 }}
                className="card flex flex-col p-6"
              >
                <div className="flex items-center justify-between">
                  <Rating value={r.rating} />
                  <Quote className="h-6 w-6 text-electric-500/30" />
                </div>
                <p className="mt-4 font-semibold">{r.title}</p>
                <blockquote className="mt-2 line-clamp-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{r.comment}</blockquote>
                <figcaption className="mt-auto flex items-center gap-3 border-t border-slate-100 pt-5 dark:border-white/5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-electric-500 to-navy-800 text-sm font-bold text-white">{r.user.name[0]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 text-sm font-semibold">
                      {r.user.name} {r.verified && <BadgeCheck className="h-4 w-4 text-electric-500" aria-label="Verified purchase" />}
                    </p>
                    {r.product && (
                      <Link to={`/product/${r.product.slug}`} className="block truncate text-xs text-slate-500 hover:text-electric-500">
                        {r.product.name} · {formatDate(r.createdAt)}
                      </Link>
                    )}
                  </div>
                </figcaption>
              </motion.figure>
            ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Categories />
      <ProductSection eyebrow="Handpicked" title="Featured products" to="/shop?featured=true" query={{ featured: true, sort: 'rating' }} />
      <PromoBanners />
      <ProductSection eyebrow="Trending" title="Best sellers" to="/shop?sort=popular" query={{ sort: 'popular' }} />
      <ProductSection eyebrow="Just dropped" title="New arrivals" to="/shop?sort=newest" query={{ sort: 'newest' }} />
      <ProductSection eyebrow="Save big" title="Special offers" to="/shop?onSale=true" query={{ onSale: true, sort: 'popular' }} />
      <Brands />
      <Testimonials />
    </>
  );
}
