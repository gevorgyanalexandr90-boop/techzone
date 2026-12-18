import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { CATEGORY_ICON_NAMES, CategoryIcon, ConfirmDialog, Modal } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { Brand, Category } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AdminPageHeader } from './AdminLayout';

type CatDraft = { name: string; description: string; icon: string; sortOrder: string };

function CategoriesPanel() {
  const { data, loading, error, refetch } = useApi<Category[]>('/categories');
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [draft, setDraft] = useState<CatDraft>({ name: '', description: '', icon: 'Smartphone', sortOrder: '0' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const open = (c: Category | 'new') => {
    setErrors({});
    setEditing(c);
    setDraft(c === 'new' ? { name: '', description: '', icon: 'Smartphone', sortOrder: String(data?.length ?? 0) } : { name: c.name, description: c.description ?? '', icon: c.icon ?? '', sortOrder: String(c.sortOrder) });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draft.name.trim().length < 2) return setErrors({ name: 'Name must be at least 2 characters' });
    setSaving(true);
    try {
      const body = { name: draft.name.trim(), description: draft.description.trim() || null, icon: draft.icon || null, sortOrder: Number(draft.sortOrder || 0) };
      if (editing === 'new') await api.post('/categories', body);
      else await api.patch(`/categories/${(editing as Category).id}`, body);
      toast.success('Category saved');
      setEditing(null);
      refetch();
    } catch (err) {
      if (err instanceof ApiError && err.errors) setErrors(err.errors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/categories/${deleting.id}`);
      toast.success('Category deleted');
      setDeleting(null);
      refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-white/5">
        <div>
          <h2 className="font-semibold">Categories</h2>
          <p className="text-xs text-slate-500">{data?.length ?? 0} categories</p>
        </div>
        <Button size="sm" onClick={() => open('new')}>
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>
      {error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-white/5">
          {loading
            ? [0, 1, 2, 3].map((k) => <li key={k} className="p-4"><Skeleton className="h-10" /></li>)
            : data!.map((c) => (
                <li key={c.id} className="flex items-center gap-4 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric-500/10 text-electric-600 dark:text-electric-400">
                    <CategoryIcon name={c.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{c.name}</p>
                    <p className="truncate text-xs text-slate-500">/{c.slug} · {c.productCount} products</p>
                  </div>
                  <button onClick={() => open(c)} className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-electric-500 dark:hover:bg-white/10" aria-label={`Edit ${c.name}`}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => setDeleting(c)} className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10" aria-label={`Delete ${c.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
        </ul>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'New category' : 'Edit category'}>
        <form onSubmit={save} className="space-y-4" noValidate>
          <Input label="Name" name="name" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} error={errors.name} />
          <Textarea label="Description" name="description" rows={3} value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} />
          <div>
            <p className="label">Icon</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_ICON_NAMES.map((n) => (
                <button type="button" key={n} onClick={() => setDraft((d) => ({ ...d, icon: n }))} className={cn('flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 transition', draft.icon === n ? 'border-electric-500 bg-electric-500/10 text-electric-500' : 'border-slate-200 text-slate-500 dark:border-white/10')} aria-label={n}>
                  <CategoryIcon name={n} className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>
          <Select label="Display order" name="sortOrder" value={draft.sortOrder} onChange={(e) => setDraft((d) => ({ ...d, sortOrder: e.target.value }))}>
            {Array.from({ length: Math.max(12, (data?.length ?? 0) + 1) }).map((_, k) => (
              <option key={k} value={k}>{k + 1}</option>
            ))}
          </Select>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title={`Delete ${deleting?.name}?`} message="Categories that still contain products can't be deleted — move or delete those products first." confirmLabel="Delete" />
    </section>
  );
}

function BrandsPanel() {
  const { data, loading, error, refetch } = useApi<Brand[]>('/brands');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Brand | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.post('/brands', { name: name.trim() });
      toast.success('Brand added');
      setName('');
      refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const rename = async () => {
    if (!editing?.name.trim()) return;
    try {
      await api.patch(`/brands/${editing.id}`, { name: editing.name.trim() });
      toast.success('Brand renamed');
      setEditing(null);
      refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/brands/${deleting.id}`);
      toast.success('Brand deleted');
      setDeleting(null);
      refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-slate-100 p-5 dark:border-white/5">
        <h2 className="font-semibold">Brands</h2>
        <form onSubmit={add} className="mt-3 flex gap-2">
          <input className="input" placeholder="New brand name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="New brand name" />
          <Button type="submit" size="md" loading={saving} disabled={!name.trim()}>
            <Plus className="h-4 w-4" /> Add
          </Button>
        </form>
      </div>
      {error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : (
        <ul className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto dark:divide-white/5">
          {loading
            ? [0, 1, 2].map((k) => <li key={k} className="p-4"><Skeleton className="h-8" /></li>)
            : data!.map((b) => (
                <li key={b.id} className="flex items-center gap-3 px-5 py-3">
                  {editing?.id === b.id ? (
                    <>
                      <input
                        autoFocus
                        className="input py-1.5"
                        value={editing.name}
                        onChange={(e) => setEditing({ id: b.id, name: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') rename();
                          if (e.key === 'Escape') setEditing(null);
                        }}
                        aria-label="Brand name"
                      />
                      <Button size="sm" onClick={rename}>Save</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                    </>
                  ) : (
                    <>
                      <p className="flex-1 text-sm font-medium">{b.name}</p>
                      <span className="text-xs text-slate-500">{b.productCount} products</span>
                      <button onClick={() => setEditing({ id: b.id, name: b.name })} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:text-electric-500" aria-label={`Rename ${b.name}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button onClick={() => setDeleting(b)} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:text-rose-500" aria-label={`Delete ${b.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </li>
              ))}
        </ul>
      )}
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title={`Delete ${deleting?.name}?`} message="Brands that are used by products can't be deleted." confirmLabel="Delete" />
    </section>
  );
}

export default function AdminCategories() {
  return (
    <div>
      <AdminPageHeader title="Categories & brands" description="Organize your catalog." />
      <div className="grid gap-6 xl:grid-cols-2">
        <CategoriesPanel />
        <BrandsPanel />
      </div>
    </div>
  );
}
