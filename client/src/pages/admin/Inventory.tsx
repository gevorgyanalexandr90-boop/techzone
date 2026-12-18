import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Boxes, DollarSign, History, PackageX, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Field';
import { Modal, Pagination, ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, errorMessage } from '@/lib/api';
import type { PageMeta } from '@/lib/types';
import { cn, formatDate, formatPrice } from '@/lib/utils';
import { AdminPageHeader } from './AdminLayout';
import { SearchInput, Tabs, td, th } from './shared';

interface Row {
  id: string;
  name: string;
  sku: string;
  stock: number;
  lowStockAlert: number;
  images: string[];
  isActive: boolean;
  soldCount: number;
  price: number;
  category: string;
}
type Meta = PageMeta & { summary: { totalUnits: number; stockValue: number; lowStock: number; outOfStock: number } };
interface Movement {
  id: string;
  change: number;
  reason: string;
  createdAt: string;
  product: { name: string; sku: string };
}

function AdjustModal({ row, onClose, onDone }: { row: Row | null; onClose: () => void; onDone: (id: string, stock: number) => void }) {
  const [mode, setMode] = useState<'add' | 'remove' | 'set'>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('Restock delivery');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { data: history, loading } = useApi<Movement[]>(row ? '/admin/inventory/movements' : null, row ? { productId: row.id } : undefined);

  if (!row) return <Modal open={false} onClose={onClose}>{null}</Modal>;
  const n = Number(amount);
  const change = mode === 'add' ? n : mode === 'remove' ? -n : n - row.stock;
  const next = row.stock + (Number.isFinite(change) ? change : 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d+$/.test(amount)) return setError('Enter a whole number');
    if (change === 0) return setError('That would not change the stock');
    if (next < 0) return setError(`Stock can't go below zero (current: ${row.stock})`);
    if (reason.trim().length < 2) return setError('Reason is required');
    setSaving(true);
    try {
      const res = await api.post<{ id: string; stock: number }>(`/admin/inventory/${row.id}/adjust`, { change, reason: reason.trim() });
      onDone(row.id, res.data.stock);
      toast.success(`Stock updated to ${res.data.stock}`);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={!!row} onClose={onClose} title="Adjust stock" size="md">
      <div className="mb-5 flex items-center gap-3">
        <ProductImage src={row.images[0]} alt={row.name} className="h-12 w-12 rounded-xl" />
        <div>
          <p className="font-semibold">{row.name}</p>
          <p className="text-xs text-slate-500">Current stock: <b>{row.stock}</b></p>
        </div>
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Tabs value={mode} onChange={(m) => { setMode(m); setError(''); setReason(m === 'add' ? 'Restock delivery' : m === 'remove' ? 'Damaged / write-off' : 'Stock count correction'); }} options={[{ value: 'add', label: 'Add stock' }, { value: 'remove', label: 'Remove stock' }, { value: 'set', label: 'Set exact' }]} />
        <Input label={mode === 'set' ? 'New stock level' : 'Quantity'} name="amount" type="number" min={0} step={1} value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} autoFocus />
        <Input label="Reason" name="reason" value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} />
        {amount && Number.isFinite(change) && <p className="text-sm text-slate-500">New stock: <b className={cn(next < 0 ? 'text-rose-500' : 'text-ink-900 dark:text-white')}>{next}</b> ({change >= 0 ? '+' : ''}{change})</p>}
        {error && <p className="text-sm font-medium text-rose-500">{error}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Update stock</Button>
        </div>
      </form>
      <div className="mt-6 border-t border-slate-100 pt-5 dark:border-white/5">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><History className="h-4 w-4" /> Recent movements</p>
        {loading ? (
          <Skeleton className="h-20" />
        ) : !history?.length ? (
          <p className="text-sm text-slate-500">No movements recorded.</p>
        ) : (
          <ul className="max-h-48 space-y-2 overflow-y-auto text-sm">
            {history.slice(0, 15).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3">
                <span className="truncate text-slate-600 dark:text-slate-400">{m.reason}</span>
                <span className="shrink-0 text-xs text-slate-400">{formatDate(m.createdAt, { dateStyle: 'short' })}</span>
                <span className={cn('w-12 shrink-0 text-right font-semibold', m.change > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>{m.change > 0 ? '+' : ''}{m.change}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

export default function AdminInventory() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const filter = (params.get('filter') as 'all' | 'low' | 'out') ?? 'all';
  const page = Number(params.get('page') ?? 1);
  const { data, meta, loading, error, refetch, setData } = useApi<Row[], Meta>('/admin/inventory', { q, filter, page, limit: 15 });
  const [adjusting, setAdjusting] = useState<Row | null>(null);

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v && v !== 'all') next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  const s = meta?.summary;
  const cards = [
    { label: 'Units in stock', value: s ? s.totalUnits.toLocaleString() : '–', icon: Boxes },
    { label: 'Stock value', value: s ? formatPrice(s.stockValue) : '–', icon: DollarSign },
    { label: 'Low stock', value: s?.lowStock ?? '–', icon: AlertTriangle, tone: 'text-amber-500' },
    { label: 'Out of stock', value: s?.outOfStock ?? '–', icon: PackageX, tone: 'text-rose-500' },
  ];

  return (
    <div>
      <AdminPageHeader title="Inventory" description="Track stock levels and log adjustments." />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card p-5">
            <Icon className={cn('h-5 w-5 text-electric-500', tone)} />
            <p className="mt-3 font-display text-2xl font-bold">{value}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/5">
          <Tabs value={filter} onChange={(v) => set('filter', v)} options={[{ value: 'all', label: 'All' }, { value: 'low', label: 'Low stock', count: s?.lowStock }, { value: 'out', label: 'Out of stock', count: s?.outOfStock }]} />
          <SearchInput value={q} onChange={(v) => set('q', v)} placeholder="Product or SKU…" className="w-full lg:max-w-xs" />
        </div>
        {error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : !loading && !data?.length ? (
          <EmptyState icon={<Boxes />} title="Nothing here" description="No products match this filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-white/[0.02]">
                <tr>
                  <th className={th}>Product</th>
                  <th className={th}>Category</th>
                  <th className={th}>Stock level</th>
                  <th className={th}>Alert at</th>
                  <th className={th}>Value</th>
                  <th className={cn(th, 'text-right')}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {loading
                  ? Array.from({ length: 8 }).map((_, k) => (
                      <tr key={k}><td colSpan={6} className="px-4 py-3"><Skeleton className="h-10" /></td></tr>
                    ))
                  : data!.map((r) => {
                      const pct = Math.min(100, (r.stock / Math.max(r.lowStockAlert * 4, 1)) * 100);
                      const tone = r.stock === 0 ? 'bg-rose-500' : r.stock <= r.lowStockAlert ? 'bg-amber-500' : 'bg-emerald-500';
                      return (
                        <tr key={r.id} className={cn('hover:bg-slate-50/60 dark:hover:bg-white/[0.02]', !r.isActive && 'opacity-60')}>
                          <td className={td}>
                            <div className="flex items-center gap-3">
                              <ProductImage src={r.images[0]} alt={r.name} className="h-10 w-10 shrink-0 rounded-lg" />
                              <div className="min-w-0">
                                <p className="max-w-64 truncate font-medium">{r.name}</p>
                                <p className="font-mono text-xs text-slate-500">{r.sku}</p>
                              </div>
                            </div>
                          </td>
                          <td className={cn(td, 'text-slate-500')}>{r.category}</td>
                          <td className={td}>
                            <div className="flex items-center gap-3">
                              <span className="w-8 font-semibold tabular-nums">{r.stock}</span>
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                                <div className={cn('h-full rounded-full', tone)} style={{ width: `${Math.max(pct, r.stock ? 4 : 0)}%` }} />
                              </div>
                            </div>
                          </td>
                          <td className={cn(td, 'text-slate-500')}>{r.lowStockAlert}</td>
                          <td className={cn(td, 'text-slate-500')}>{formatPrice(r.stock * r.price)}</td>
                          <td className={cn(td, 'text-right')}>
                            <Button size="sm" variant="outline" onClick={() => setAdjusting(r)}>
                              <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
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
      <AdjustModal
        key={adjusting?.id}
        row={adjusting}
        onClose={() => setAdjusting(null)}
        onDone={(id, stock) => {
          setData((list) => list?.map((r) => (r.id === id ? { ...r, stock } : r)) ?? null);
          refetch();
        }}
      />
    </div>
  );
}
