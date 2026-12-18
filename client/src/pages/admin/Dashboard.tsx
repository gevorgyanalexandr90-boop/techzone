import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, DollarSign, Package, ShoppingCart, Users } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { ProductImage } from '@/components/ui/Misc';
import { useApi } from '@/hooks/useApi';
import type { Order, OrderStatus, Product } from '@/lib/types';
import { cn, formatCompact, formatDate, formatPrice, titleCase } from '@/lib/utils';
import { useTheme } from '@/store/theme';
import { StatusBadge } from '../account/Orders';
import { AdminPageHeader } from './AdminLayout';

interface Stats {
  totals: {
    revenue: number;
    orders: number;
    customers: number;
    products: number;
    revenue30: number;
    revenueChange: number;
    orders30: number;
    ordersChange: number;
    averageOrderValue: number;
  };
  ordersByStatus: Record<OrderStatus, number>;
  revenueDaily: { date: string; revenue: number; orders: number }[];
  revenueMonthly: { month: string; revenue: number; orders: number }[];
  categorySales: { name: string; revenue: number }[];
  recentOrders: Order[];
  lowStock: { id: string; name: string; stock: number; lowStockAlert: number; images: string[] }[];
  topProducts: Product[];
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  PENDING: '#f59e0b',
  PROCESSING: '#2f7bff',
  SHIPPED: '#8b5cf6',
  DELIVERED: '#10b981',
  CANCELLED: '#f43f5e',
};
const CAT_COLORS = ['#2f7bff', '#60a5fa', '#1a4fc4', '#93c5fd', '#10224d', '#38bdf8'];

function StatCard({ label, value, icon: Icon, change, sub }: { label: string; value: string; icon: typeof DollarSign; change?: number; sub?: string }) {
  const up = (change ?? 0) >= 0;
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric-500/10 text-electric-600 dark:text-electric-400">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl font-bold sm:text-3xl">{value}</p>
      <div className="mt-2 flex items-center gap-1.5 text-xs">
        {change !== undefined && (
          <span className={cn('flex items-center gap-0.5 font-semibold', up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>
            {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
            {Math.abs(change)}%
          </span>
        )}
        {sub && <span className="text-slate-500">{sub}</span>}
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label, money = true }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-xl dark:border-white/10 dark:bg-ink-850">
      <p className="mb-1 font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-slate-500">
          {p.name}: <b className="text-ink-900 dark:text-white">{money && p.name !== 'Orders' ? formatPrice(p.value) : p.value}</b>
        </p>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { data, loading, error, refetch } = useApi<Stats>('/admin/stats');
  const [range, setRange] = useState<'30d' | '12m'>('30d');
  const dark = useTheme((s) => s.theme === 'dark');
  const grid = dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
  const axis = dark ? '#64748b' : '#94a3b8';

  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (loading || !data)
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((k) => (
            <Skeleton key={k} className="h-36 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );

  const t = data.totals;
  const series =
    range === '30d'
      ? data.revenueDaily.map((d) => ({ label: formatDate(d.date, { month: 'short', day: 'numeric' }), Revenue: d.revenue, Orders: d.orders }))
      : data.revenueMonthly.map((m) => ({ label: formatDate(`${m.month}-01T12:00:00Z`, { month: 'short', year: '2-digit' }), Revenue: m.revenue, Orders: m.orders }));
  const statusData = (Object.keys(data.ordersByStatus) as OrderStatus[]).map((s) => ({ name: titleCase(s), value: data.ordersByStatus[s], status: s }));
  const totalStatus = statusData.reduce((s, d) => s + d.value, 0);

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Dashboard" description="Store performance at a glance." />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total sales" value={formatPrice(t.revenue)} icon={DollarSign} change={t.revenueChange} sub="vs previous 30 days" />
        <StatCard label="Total orders" value={t.orders.toLocaleString()} icon={ShoppingCart} change={t.ordersChange} sub={`${t.orders30} in last 30 days`} />
        <StatCard label="Customers" value={t.customers.toLocaleString()} icon={Users} sub="Registered accounts" />
        <StatCard label="Active products" value={t.products.toLocaleString()} icon={Package} sub={`AOV ${formatPrice(t.averageOrderValue)}`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Revenue</h2>
              <p className="text-xs text-slate-500">{range === '30d' ? `${formatPrice(t.revenue30)} in the last 30 days` : 'Last 12 months'}</p>
            </div>
            <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-white/5">
              {(['30d', '12m'] as const).map((r) => (
                <button key={r} onClick={() => setRange(r)} className={cn('cursor-pointer rounded-lg px-3 py-1.5 transition', range === r ? 'bg-white shadow-sm dark:bg-ink-800' : 'text-slate-500')}>
                  {r === '30d' ? '30 days' : '12 months'}
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2f7bff" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2f7bff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axis, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tick={{ fill: axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${formatCompact(v)}`} width={56} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="Revenue" stroke="#2f7bff" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold">Orders by status</h2>
          <p className="text-xs text-slate-500">{totalStatus} orders all time</p>
          <div className="relative h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={2} stroke="none">
                  {statusData.map((d) => (
                    <Cell key={d.status} fill={STATUS_COLORS[d.status]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip money={false} />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold">{totalStatus}</span>
              <span className="text-xs text-slate-500">orders</span>
            </div>
          </div>
          <ul className="mt-2 space-y-2">
            {statusData.map((d) => (
              <li key={d.status} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[d.status] }} />
                  {d.name}
                </span>
                <span className="font-semibold">{d.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-5">
          <h2 className="font-semibold">Sales by category</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categorySales} layout="vertical" margin={{ left: 0, right: 8 }}>
                <CartesianGrid stroke={grid} horizontal={false} />
                <XAxis type="number" tick={{ fill: axis, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${formatCompact(v)}`} />
                <YAxis type="category" dataKey="name" tick={{ fill: axis, fontSize: 11 }} axisLine={false} tickLine={false} width={96} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: grid }} />
                <Bar dataKey="revenue" name="Revenue" radius={[0, 6, 6, 0]} barSize={18}>
                  {data.categorySales.map((_, k) => (
                    <Cell key={k} fill={CAT_COLORS[k % CAT_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Top products</h2>
            <Link to="/admin/products" className="text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400">View all</Link>
          </div>
          <ul className="mt-4 space-y-3">
            {data.topProducts.map((p, k) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="w-4 text-xs font-bold text-slate-400">{k + 1}</span>
                <ProductImage src={p.images[0]} alt={p.name} className="h-11 w-11 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-slate-500">{formatPrice(p.price)}</p>
                </div>
                <span className="text-sm font-semibold">{p.soldCount} sold</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Low stock
            </h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400">Manage</Link>
          </div>
          {data.lowStock.length === 0 ? (
            <p className="mt-6 text-center text-sm text-slate-500">All products are well stocked.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <ProductImage src={p.images[0]} alt={p.name} className="h-11 w-11 rounded-xl" />
                  <p className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</p>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', p.stock === 0 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400')}>
                    {p.stock === 0 ? 'Out' : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-5">
          <h2 className="font-semibold">Recent orders</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-electric-600 hover:underline dark:text-electric-400">View all orders</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase dark:bg-white/[0.02]">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {data.recentOrders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <Link to={`/admin/orders?q=${o.orderNumber}`} className="font-mono text-xs font-semibold hover:text-electric-500">{o.orderNumber}</Link>
                  </td>
                  <td className="px-5 py-3.5">{o.customerName}</td>
                  <td className="px-5 py-3.5 text-slate-500">{formatDate(o.createdAt)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-3.5 text-right font-semibold">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
