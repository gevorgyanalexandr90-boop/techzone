import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Package, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Field';
import { ConfirmDialog, Pagination, ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, errorMessage } from '@/lib/api';
import type { Category, PageMeta, Product } from '@/lib/types';
import { cn, formatPrice } from '@/lib/utils';
import { AdminPageHeader } from './AdminLayout';
import { SearchInput, Tabs, td, th } from './shared';

type Status = 'all' | 'active' | 'inactive' | 'low' | 'out';

export default function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = (params.get('status') as Status) ?? 'all';
  const category = params.get('category') ?? '';
  const page = Number(params.get('page') ?? 1);
  const { data: categories } = useApi<Category[]>('/categories');
  const { data, meta, loading, error, refetch, setData } = useApi<Product[], PageMeta>('/admin/products', { q, status, category, page, limit: 15 });
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v && v !== 'all') next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  const patchStatus = async (p: Product, body: { isActive?: boolean; isFeatured?: boolean }) => {
    try {
      await api.patch(`/products/${p.id}/status`, body);
      setData((list) => list?.map((x) => (x.id === p.id ? { ...x, ...body } : x)) ?? null);
      toast.success('Product updated');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      const res = await api.delete<unknown>(`/products/${deleting.id}`);
      toast.success(res.message as string);
      setDeleting(null);
      refetch();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={meta ? `${meta.total} products` : undefined}
        actions={
          <Link to="/admin/products/new">
            <Button>
              <Plus className="h-4 w-4" /> Add product
            </Button>
          </Link>
        }
      />
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center dark:border-white/5">
          <Tabs<Status>
            value={status}
            onChange={(v) => set('status', v)}
            options={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Hidden' },
              { value: 'low', label: 'Low stock' },
              { value: 'out', label: 'Out of stock' },
            ]}
          />
          <div className="flex flex-1 gap-3 lg:justify-end">
            <div className="w-48">
              <Select value={category} onChange={(e) => set('category', e.target.value)} aria-label="Filter by category" className="py-2">
                <option value="">All categories</option>
                {categories?.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <SearchInput value={q} onChange={(v) => set('q', v)} placeholder="Search name, SKU, brand…" className="w-full max-w-xs" />
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : !loading && !data?.length ? (
          <EmptyState icon={<Package />} title="No products found" description="Try a different filter or add a new product." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-white/[0.02]">
                <tr>
                  <th className={th}>Product</th>
                  <th className={th}>Category</th>
                  <th className={th}>Price</th>
                  <th className={th}>Stock</th>
                  <th className={th}>Sold</th>
                  <th className={th}>Status</th>
                  <th className={cn(th, 'text-right')}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {loading
                  ? Array.from({ length: 8 }).map((_, k) => (
                      <tr key={k}>
                        <td colSpan={7} className="px-4 py-3">
                          <Skeleton className="h-11" />
                        </td>
                      </tr>
                    ))
                  : data!.map((p) => (
                      <tr key={p.id} className={cn('hover:bg-slate-50/60 dark:hover:bg-white/[0.02]', !p.isActive && 'opacity-60')}>
                        <td className={td}>
                          <div className="flex items-center gap-3">
                            <ProductImage src={p.images[0]} alt={p.name} className="h-11 w-11 shrink-0 rounded-xl" />
                            <div className="min-w-0">
                              <p className="max-w-64 truncate font-medium">{p.name}</p>
                              <p className="font-mono text-xs text-slate-500">{p.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className={cn(td, 'text-slate-500')}>{p.category?.name}</td>
                        <td className={td}>
                          <p className="font-semibold">{formatPrice(p.price)}</p>
                          {p.compareAtPrice && <p className="text-xs text-slate-400 line-through">{formatPrice(p.compareAtPrice)}</p>}
                        </td>
                        <td className={td}>
                          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', p.stock === 0 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : p.stock <= p.lowStockAlert ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400')}>
                            {p.stock}
                          </span>
                        </td>
                        <td className={cn(td, 'text-slate-500')}>{p.soldCount}</td>
                        <td className={td}>
                          <span className={cn('text-xs font-semibold', p.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500')}>{p.isActive ? 'Active' : 'Hidden'}</span>
                          {p.isFeatured && <span className="ml-2 text-xs font-semibold text-electric-600 dark:text-electric-400">Featured</span>}
                        </td>
                        <td className={cn(td, 'text-right')}>
                          <div className="flex justify-end gap-1">
                            <button onClick={() => patchStatus(p, { isFeatured: !p.isFeatured })} className={cn('cursor-pointer rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10', p.isFeatured ? 'text-amber-500' : 'text-slate-400')} title={p.isFeatured ? 'Unfeature' : 'Feature'} aria-label="Toggle featured">
                              <Star className={cn('h-4 w-4', p.isFeatured && 'fill-current')} />
                            </button>
                            <button onClick={() => patchStatus(p, { isActive: !p.isActive })} className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink-900 dark:hover:bg-white/10 dark:hover:text-white" title={p.isActive ? 'Hide from store' : 'Show in store'} aria-label="Toggle visibility">
                              {p.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </button>
                            <Link to={`/admin/products/${p.id}`} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-electric-500 dark:hover:bg-white/10" title="Edit" aria-label="Edit product">
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button onClick={() => setDeleting(p)} className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10" title="Delete" aria-label="Delete product">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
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
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        title={`Delete ${deleting?.name}?`}
        message="If this product has been ordered before, it will be archived (hidden) instead so order history stays intact."
        confirmLabel="Delete"
      />
    </div>
  );
}
