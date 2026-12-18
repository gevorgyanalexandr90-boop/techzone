import { useState } from 'react';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AddressFields, emptyAddress, validateAddress } from '@/components/forms/AddressFields';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Checkbox, Input } from '@/components/ui/Field';
import { ConfirmDialog, Modal } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { Address, ShippingAddress } from '@/lib/types';

type Draft = ShippingAddress & { label: string; isDefault: boolean };

export default function Addresses() {
  const { data, loading, error, refetch } = useApi<Address[]>('/users/me/addresses');
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>({ ...emptyAddress, label: 'Home', isDefault: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Address | null>(null);
  const [busy, setBusy] = useState(false);

  const open = (a: Address | 'new') => {
    setErrors({});
    setEditing(a);
    setDraft(
      a === 'new'
        ? { ...emptyAddress, label: data?.length ? 'Work' : 'Home', isDefault: !data?.length }
        : { label: a.label, fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state ?? '', postalCode: a.postalCode, country: a.country, isDefault: a.isDefault },
    );
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateAddress(draft);
    if (!draft.label.trim()) errs.label = 'Label is required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      if (editing === 'new') await api.post('/users/me/addresses', draft);
      else await api.put(`/users/me/addresses/${(editing as Address).id}`, draft);
      toast.success('Address saved');
      setEditing(null);
      refetch();
    } catch (err) {
      if (err instanceof ApiError && err.errors) setErrors(err.errors);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const makeDefault = async (a: Address) => {
    try {
      await api.put(`/users/me/addresses/${a.id}`, { ...a, isDefault: true });
      toast.success(`${a.label} is now your default address`);
      refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.delete(`/users/me/addresses/${deleting.id}`);
      toast.success('Address removed');
      setDeleting(null);
      refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Saved addresses</h2>
        {!!data?.length && (
          <Button size="sm" onClick={() => open('new')}>
            <Plus className="h-4 w-4" /> Add address
          </Button>
        )}
      </div>
      {error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : !data?.length ? (
        <EmptyState className="card" icon={<MapPin />} title="No saved addresses" description="Save an address for faster checkout." action={<Button onClick={() => open('new')}>Add address</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((a) => (
            <div key={a.id} className="card flex flex-col p-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{a.label}</p>
                {a.isDefault && <span className="rounded-full bg-electric-500/10 px-2.5 py-0.5 text-xs font-semibold text-electric-600 dark:text-electric-400">Default</span>}
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {a.fullName}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}{a.state && `, ${a.state}`} {a.postalCode}<br />{a.country} · {a.phone}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-white/5">
                <Button size="sm" variant="ghost" onClick={() => open(a)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                {!a.isDefault && (
                  <Button size="sm" variant="ghost" onClick={() => makeDefault(a)}>
                    <Star className="h-3.5 w-3.5" /> Set default
                  </Button>
                )}
                <Button size="sm" variant="ghost" className="ml-auto text-rose-600" onClick={() => setDeleting(a)}>
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add address' : 'Edit address'} size="lg">
        <form onSubmit={save} className="space-y-4" noValidate>
          <Input label="Label" name="label" value={draft.label} onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))} error={errors.label} placeholder="Home, Work…" maxLength={30} />
          <AddressFields value={draft} onChange={(v) => setDraft((d) => ({ ...d, ...v }))} errors={errors} />
          <Checkbox label="Set as default address" checked={draft.isDefault} onChange={(e) => setDraft((d) => ({ ...d, isDefault: e.target.checked }))} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save address
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Remove address?" message={`“${deleting?.label}” will be removed from your account.`} confirmLabel="Remove" />
    </div>
  );
}
