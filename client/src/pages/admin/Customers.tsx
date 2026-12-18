import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Shield, ShieldOff, UserCheck, UserX, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, EmptyState, ErrorState, PageLoader, Skeleton } from '@/components/ui/Feedback';
import { Modal, Pagination } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import { api, errorMessage } from '@/lib/api';
import type { Address, Order, PageMeta, Role } from '@/lib/types';
import { cn, formatDate, formatPrice, initials } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { StatusBadge } from '../account/Orders';
import { AdminPageHeader } from './AdminLayout';
import { SearchInput, Tabs, td, th } from './shared';

interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}
type CustomerDetail = Omit<Customer, 'orderCount' | 'totalSpent'> & { addresses: Address[]; orders: Order[] };

function CustomerDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, loading, error } = useApi<CustomerDetail>(id ? `/admin/customers/${id}` : null);
  return (
    <Modal open={!!id} onClose={onClose} side="right" size="lg" title="Customer details">
      {loading ? (
        <PageLoader />
      ) : error || !data ? (
        <ErrorState message={error ?? 'Not found'} />
      ) : (
        <div className="space-y-6 p-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-electric-500 to-navy-800 text-lg font-bold text-white">{initials(data.firstName, data.lastName)}</span>
            <div>
              <p className="text-lg font-semibold">{data.firstName} {data.lastName}</p>
              <p className="text-sm text-slate-500">{data.email}{data.phone && ` · ${data.phone}`}</p>
              <p className="text-xs text-slate-500">Joined {formatDate(data.createdAt)}</p>
            </div>
          </div>
          <div>
            <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">Addresses</p>
            {data.addresses.length === 0 ? (
              <p className="text-sm text-slate-500">No saved addresses.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.addresses.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-white/10">
                    <p className="font-medium">{a.label} {a.isDefault && <span className="text-xs text-electric-500">(default)</span>}</p>
                    <p className="text-slate-500">{a.line1}, {a.city} {a.postalCode}, {a.country}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">Recent orders</p>
            {data.orders.length === 0 ? (
              <p className="text-sm text-slate-500">No orders yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-white/5 dark:border-white/10">
                {data.orders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <div>
                      <p className="font-mono text-xs font-semibold">{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">{formatDate(o.createdAt)} · {o.items.length} items</p>
                    </div>
                    <StatusBadge status={o.status} />
                    <span className="font-semibold">{formatPrice(o.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function AdminCustomers() {
  const [params, setParams] = useSearchParams();
  const me = useAuth((s) => s.user);
  const q = params.get('q') ?? '';
  const role = params.get('role') ?? '';
  const page = Number(params.get('page') ?? 1);
  const { data, meta, loading, error, refetch, setData } = useApi<Customer[], PageMeta>('/admin/customers', { q, role, page, limit: 15 });
  const [viewing, setViewing] = useState<string | null>(null);

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };

  const patch = async (c: Customer, body: { isActive?: boolean; role?: Role }, msg: string) => {
    if (body.role && !window.confirm(`${body.role === 'ADMIN' ? 'Grant' : 'Remove'} admin access for ${c.firstName}?`)) return;
    try {
      await api.patch(`/admin/customers/${c.id}`, body);
      setData((list) => list?.map((x) => (x.id === c.id ? { ...x, ...body } : x)) ?? null);
      toast.success(msg);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div>
      <AdminPageHeader title="Customers" description={meta ? `${meta.total} accounts` : undefined} />
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/5">
          <Tabs value={role} onChange={(v) => set('role', v)} options={[{ value: '', label: 'All' }, { value: 'CUSTOMER', label: 'Customers' }, { value: 'ADMIN', label: 'Admins' }]} />
          <SearchInput value={q} onChange={(v) => set('q', v)} placeholder="Name or email…" className="w-full lg:max-w-xs" />
        </div>
        {error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : !loading && !data?.length ? (
          <EmptyState icon={<Users />} title="No customers found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-white/[0.02]">
                <tr>
                  <th className={th}>Customer</th>
                  <th className={th}>Joined</th>
                  <th className={th}>Orders</th>
                  <th className={th}>Total spent</th>
                  <th className={th}>Status</th>
                  <th className={cn(th, 'text-right')}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {loading
                  ? Array.from({ length: 8 }).map((_, k) => (
                      <tr key={k}><td colSpan={6} className="px-4 py-3"><Skeleton className="h-10" /></td></tr>
                    ))
                  : data!.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02]">
                        <td className={td}>
                          <button onClick={() => setViewing(c.id)} className="flex cursor-pointer items-center gap-3 text-left">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xs font-bold dark:bg-white/10">{initials(c.firstName, c.lastName)}</span>
                            <span>
                              <span className="block font-medium hover:text-electric-500">{c.firstName} {c.lastName}</span>
                              <span className="text-xs text-slate-500">{c.email}</span>
                            </span>
                          </button>
                        </td>
                        <td className={cn(td, 'text-slate-500')}>{formatDate(c.createdAt)}</td>
                        <td className={td}>{c.orderCount}</td>
                        <td className={cn(td, 'font-semibold')}>{formatPrice(c.totalSpent)}</td>
                        <td className={td}>
                          <div className="flex flex-wrap gap-1.5">
                            {c.role === 'ADMIN' && <Badge className="bg-electric-500/10 text-electric-600 ring-electric-500/20 dark:text-electric-400">Admin</Badge>}
                            <Badge className={c.isActive ? 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400'}>{c.isActive ? 'Active' : 'Disabled'}</Badge>
                          </div>
                        </td>
                        <td className={cn(td, 'text-right')}>
                          {c.id !== me?.id && (
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => patch(c, { role: c.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN' }, 'Role updated')}
                                className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-electric-500 dark:hover:bg-white/10"
                                title={c.role === 'ADMIN' ? 'Remove admin' : 'Make admin'}
                                aria-label="Toggle admin role"
                              >
                                {c.role === 'ADMIN' ? <ShieldOff className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                              </button>
                              <button
                                onClick={() => patch(c, { isActive: !c.isActive }, c.isActive ? 'Account disabled' : 'Account enabled')}
                                className={cn('cursor-pointer rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10', c.isActive ? 'text-slate-400 hover:text-rose-500' : 'text-emerald-500')}
                                title={c.isActive ? 'Disable account' : 'Enable account'}
                                aria-label="Toggle account status"
                              >
                                {c.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                              </button>
                            </div>
                          )}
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
      <CustomerDrawer id={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
