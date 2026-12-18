import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchX, SlidersHorizontal, Star, X } from 'lucide-react';
import { ProductGrid } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Checkbox, Select } from '@/components/ui/Field';
import { CategoryIcon, Modal, Pagination } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import type { Brand, Category, PageMeta, Product } from '@/lib/types';
import { cn } from '@/lib/utils';

type Meta = PageMeta & { priceRange: { min: number; max: number } };

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A–Z' },
];

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data: categories } = useApi<Category[]>('/categories');
  const { data: brands } = useApi<Brand[]>('/brands');

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const brand = useMemo(() => (params.get('brand') ?? '').split(',').filter(Boolean), [params]);
  const sort = params.get('sort') ?? 'newest';
  const page = Number(params.get('page') ?? 1);
  const minPrice = params.get('minPrice') ?? '';
  const maxPrice = params.get('maxPrice') ?? '';
  const minRating = params.get('minRating') ?? '';
  const inStock = params.get('inStock') === 'true';
  const onSale = params.get('onSale') === 'true';
  const featured = params.get('featured') === 'true';

  const query = { q, category, brand, sort, page, limit: 12, minPrice, maxPrice, minRating, inStock: inStock || undefined, onSale: onSale || undefined, featured: featured || undefined };
  const { data: products, meta, loading, error, refetch } = useApi<Product[], Meta>('/products', query);

  const update = (patch: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === 'false') next.delete(k);
      else next.set(k, v);
    }
    if (resetPage) next.delete('page');
    setParams(next);
  };

  // Local price inputs, applied on blur / enter.
  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });
  useEffect(() => setPriceDraft({ min: minPrice, max: maxPrice }), [minPrice, maxPrice]);

  const activeCategory = categories?.find((c) => c.slug === category);
  const title = q ? `Results for “${q}”` : activeCategory?.name ?? (onSale ? 'Special offers' : featured ? 'Featured products' : 'All products');

  const chips: { label: string; clear: () => void }[] = [];
  if (q) chips.push({ label: `“${q}”`, clear: () => update({ q: null }) });
  if (activeCategory) chips.push({ label: activeCategory.name, clear: () => update({ category: null }) });
  brand.forEach((b) => chips.push({ label: brands?.find((x) => x.slug === b)?.name ?? b, clear: () => update({ brand: brand.filter((x) => x !== b).join(',') || null }) }));
  if (minPrice || maxPrice) chips.push({ label: `$${minPrice || 0} – ${maxPrice ? `$${maxPrice}` : 'any'}`, clear: () => update({ minPrice: null, maxPrice: null }) });
  if (minRating) chips.push({ label: `${minRating}★ & up`, clear: () => update({ minRating: null }) });
  if (inStock) chips.push({ label: 'In stock', clear: () => update({ inStock: null }) });
  if (onSale) chips.push({ label: 'On sale', clear: () => update({ onSale: null }) });
  if (featured) chips.push({ label: 'Featured', clear: () => update({ featured: null }) });

  const filters = (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 text-sm font-semibold">Category</h3>
        <div className="space-y-1">
          <button onClick={() => update({ category: null })} className={cn('flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition', !category ? 'bg-electric-500/10 font-semibold text-electric-600 dark:text-electric-400' : 'hover:bg-slate-100 dark:hover:bg-white/5')}>
            All categories
          </button>
          {categories?.map((c) => (
            <button
              key={c.id}
              onClick={() => update({ category: c.slug })}
              className={cn('flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition', category === c.slug ? 'bg-electric-500/10 font-semibold text-electric-600 dark:text-electric-400' : 'hover:bg-slate-100 dark:hover:bg-white/5')}
            >
              <CategoryIcon name={c.icon} className="h-4 w-4 opacity-70" />
              <span className="flex-1">{c.name}</span>
              <span className="text-xs text-slate-400">{c.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">Price</h3>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update({ minPrice: priceDraft.min || null, maxPrice: priceDraft.max || null });
          }}
        >
          <input type="number" min={0} inputMode="numeric" placeholder={`$${meta?.priceRange.min ?? 0}`} value={priceDraft.min} onChange={(e) => setPriceDraft((d) => ({ ...d, min: e.target.value }))} className="input py-2" aria-label="Minimum price" />
          <span className="text-slate-400">–</span>
          <input type="number" min={0} inputMode="numeric" placeholder={`$${meta?.priceRange.max ?? ''}`} value={priceDraft.max} onChange={(e) => setPriceDraft((d) => ({ ...d, max: e.target.value }))} className="input py-2" aria-label="Maximum price" />
          <Button type="submit" size="sm" variant="secondary">
            Go
          </Button>
        </form>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">Brand</h3>
        <div className="max-h-64 space-y-2.5 overflow-y-auto pr-2">
          {brands
            ?.filter((b) => (b.productCount ?? 0) > 0)
            .map((b) => (
              <Checkbox
                key={b.id}
                label={
                  <span className="flex flex-1 justify-between">
                    {b.name} <span className="text-xs text-slate-400">{b.productCount}</span>
                  </span>
                }
                className="w-full"
                checked={brand.includes(b.slug)}
                onChange={(e) => update({ brand: (e.target.checked ? [...brand, b.slug] : brand.filter((x) => x !== b.slug)).join(',') || null })}
              />
            ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold">Customer rating</h3>
        <div className="space-y-1">
          {[4, 3].map((r) => (
            <button
              key={r}
              onClick={() => update({ minRating: minRating === String(r) ? null : String(r) })}
              className={cn('flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm transition', minRating === String(r) ? 'bg-electric-500/10 font-semibold text-electric-600 dark:text-electric-400' : 'hover:bg-slate-100 dark:hover:bg-white/5')}
            >
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {r} stars & up
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Availability</h3>
        <Checkbox label="In stock only" checked={inStock} onChange={(e) => update({ inStock: e.target.checked ? 'true' : null })} />
        <Checkbox label="On sale" checked={onSale} onChange={(e) => update({ onSale: e.target.checked ? 'true' : null })} />
        <Checkbox label="Featured" checked={featured} onChange={(e) => update({ featured: e.target.checked ? 'true' : null })} />
      </div>
    </div>
  );

  return (
    <div className="container-tz py-10">
      <div className="mb-8">
        <p className="text-sm text-slate-500">Shop</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{title}</h1>
        {activeCategory?.description && <p className="mt-2 max-w-2xl text-slate-500 dark:text-slate-400">{activeCategory.description}</p>}
      </div>

      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24">{filters}</div>
        </aside>

        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">{loading ? 'Loading…' : `${meta?.total ?? 0} products`}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal className="h-4 w-4" /> Filters {chips.length > 0 && `(${chips.length})`}
              </Button>
              <div className="w-48">
                <Select value={sort} onChange={(e) => update({ sort: e.target.value === 'newest' ? null : e.target.value })} aria-label="Sort products" className="py-2">
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <button key={c.label} onClick={c.clear} className="flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 py-1.5 pr-2.5 pl-3.5 text-xs font-medium transition hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15">
                  {c.label} <X className="h-3.5 w-3.5" />
                </button>
              ))}
              <button onClick={() => setParams(new URLSearchParams())} className="cursor-pointer px-2 text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400">
                Clear all
              </button>
            </div>
          )}

          {error ? (
            <ErrorState message={error} onRetry={refetch} />
          ) : !loading && products?.length === 0 ? (
            <EmptyState
              icon={<SearchX />}
              title="No products found"
              description="Try adjusting your filters or search for something else."
              action={<Button onClick={() => setParams(new URLSearchParams())}>Reset filters</Button>}
            />
          ) : (
            <ProductGrid products={products} loading={loading} count={12} className="xl:grid-cols-3" />
          )}

          {meta && meta.totalPages > 1 && (
            <div className="mt-12">
              <Pagination
                page={page}
                totalPages={meta.totalPages}
                onChange={(p) => {
                  update({ page: String(p) }, false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          )}
        </div>
      </div>

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} side="right" size="sm" title="Filters">
        <div className="p-6">{filters}</div>
        <div className="sticky bottom-0 border-t border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-ink-900">
          <Button className="w-full" onClick={() => setFiltersOpen(false)}>
            Show {meta?.total ?? 0} products
          </Button>
        </div>
      </Modal>
    </div>
  );
}
