import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Boxes, ExternalLink, FolderTree, LayoutDashboard, LogOut, Menu, Moon, Package, ShoppingCart, Sun, Users, X } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { useSession } from '@/hooks/useSession';
import { cn, initials } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useTheme } from '@/store/theme';

const links = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories & brands', icon: FolderTree },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/customers', label: 'Customers', icon: Users },
];

export function AdminPageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export default function AdminLayout() {
  const user = useAuth((s) => s.user);
  const { theme, toggle } = useTheme();
  const { signOut } = useSession();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-4">
      <p className="mb-2 px-3 text-[11px] font-semibold tracking-widest text-slate-500 uppercase">Manage</p>
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-electric-500 text-white shadow-[0_8px_24px_-12px_rgb(47_123_255/0.9)]' : 'text-slate-400 hover:bg-white/5 hover:text-white')
          }
        >
          <Icon className="h-[18px] w-[18px]" /> {label}
        </NavLink>
      ))}
      <div className="mt-auto space-y-1 pt-6">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white">
          <ExternalLink className="h-[18px] w-[18px]" /> View storefront
        </Link>
        <button onClick={signOut} className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-rose-400">
          <LogOut className="h-[18px] w-[18px]" /> Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-ink-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink-950 text-white lg:flex dark:border-r dark:border-white/[0.06]">
        <div className="flex h-16 items-center border-b border-white/[0.06] px-6">
          <Logo to="/admin" className="text-white" />
        </div>
        {nav}
      </aside>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="absolute inset-y-0 left-0 flex w-64 flex-col bg-ink-950 text-white">
              <div className="flex h-16 items-center justify-between border-b border-white/[0.06] px-5">
                <Logo to="/admin" className="text-white" />
                <button onClick={() => setOpen(false)} className="cursor-pointer p-2" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {nav}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-xl sm:px-6 dark:border-white/[0.06] dark:bg-ink-950/80">
          <button className="cursor-pointer rounded-lg p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <p className="text-sm font-semibold text-slate-500">Admin</p>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={toggle} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-electric-500 to-navy-800 text-xs font-bold text-white">{initials(user?.firstName, user?.lastName)}</span>
              <div className="hidden sm:block">
                <p className="text-sm leading-tight font-semibold">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-slate-500">Administrator</p>
              </div>
            </div>
          </div>
        </header>
        <motion.main key={location.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}
