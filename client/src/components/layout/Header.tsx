import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Moon, Package, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { useSession } from '@/hooks/useSession';
import type { Category } from '@/lib/types';
import { cn, initials } from '@/lib/utils';
import { useAuth } from '@/store/auth';
import { useCart } from '@/store/cart';
import { useTheme } from '@/store/theme';
import { useWishlist } from '@/store/wishlist';
import { CategoryIcon } from '../ui/Misc';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

function IconButton({ children, label, onClick, to, badge }: { children: React.ReactNode; label: string; onClick?: () => void; to?: string; badge?: number }) {
  const cls =
    'relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10';
  const b =
    badge && badge > 0 ? (
      <motion.span
        key={badge}
        initial={{ scale: 0.4 }}
        animate={{ scale: 1 }}
        className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-electric-500 px-1 text-[10px] font-bold text-white"
      >
        {badge > 99 ? '99+' : badge}
      </motion.span>
    ) : null;
  return to ? (
    <Link to={to} className={cls} aria-label={label}>
      {children}
      {b}
    </Link>
  ) : (
    <button onClick={onClick} className={cls} aria-label={label}>
      {children}
      {b}
    </button>
  );
}

export function Header() {
  const { user } = useAuth();
  const itemCount = useCart((s) => s.cart.itemCount);
  const setDrawer = useCart((s) => s.setDrawer);
  const wishCount = useWishlist((s) => s.ids.size);
  const { theme, toggle } = useTheme();
  const { signOut } = useSession();
  const { data: categories } = useApi<Category[]>('/categories');
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
    setUserOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => userRef.current && !userRef.current.contains(e.target as Node) && setUserOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const navCls = ({ isActive }: { isActive: boolean }) =>
    cn('rounded-full px-3.5 py-2 text-sm font-medium transition', isActive ? 'text-electric-600 dark:text-electric-400' : 'text-slate-600 hover:text-ink-900 dark:text-slate-300 dark:hover:text-white');

  return (
    <>
      <div className="bg-ink-950 text-center text-xs font-medium text-slate-300">
        <div className="container-tz flex h-9 items-center justify-center gap-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-electric-400" />
          Free shipping over $99<span className="hidden sm:inline"> · 30-day hassle-free returns · 2-year warranty</span>
        </div>
      </div>
      <header
        className={cn(
          'sticky top-0 z-40 border-b transition-all duration-300',
          scrolled ? 'border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-950/80' : 'border-transparent bg-white dark:bg-ink-950',
        )}
        onMouseLeave={() => setMegaOpen(false)}
      >
        <div className="container-tz flex h-[68px] items-center gap-2 sm:gap-4">
          <button className="-ml-2 cursor-pointer rounded-lg p-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-6 w-6" />
          </button>
          <Logo />

          <nav className="ml-6 hidden items-center lg:flex">
            <NavLink to="/" end className={navCls}>
              Home
            </NavLink>
            <button
              onMouseEnter={() => setMegaOpen(true)}
              onClick={() => setMegaOpen((o) => !o)}
              className="flex cursor-pointer items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-slate-600 hover:text-ink-900 dark:text-slate-300 dark:hover:text-white"
              aria-expanded={megaOpen}
            >
              Categories <ChevronDown className={cn('h-4 w-4 transition', megaOpen && 'rotate-180')} />
            </button>
            <NavLink to="/shop" end className={navCls}>
              Shop all
            </NavLink>
            <NavLink to="/shop?onSale=true" className={() => navCls({ isActive: location.search.includes('onSale') })}>
              Deals
            </NavLink>
          </nav>

          <SearchBox className="ml-auto hidden w-full max-w-sm md:block" />

          <div className="ml-auto flex items-center gap-0.5 md:ml-2">
            <div className="md:hidden">
              <IconButton label="Search" onClick={() => setSearchOpen((o) => !o)}>
                <Search className="h-5 w-5" />
              </IconButton>
            </div>
            <IconButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </motion.span>
              </AnimatePresence>
            </IconButton>
            <div className="hidden sm:block">
              <IconButton label="Wishlist" to="/wishlist" badge={wishCount}>
                <Heart className="h-5 w-5" />
              </IconButton>
            </div>
            <IconButton label="Open cart" onClick={() => setDrawer(true)} badge={itemCount}>
              <ShoppingBag className="h-5 w-5" />
            </IconButton>

            {user ? (
              <div className="relative ml-1" ref={userRef}>
                <button
                  onClick={() => setUserOpen((o) => !o)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-electric-500 to-navy-800 text-xs font-bold text-white ring-2 ring-white dark:ring-ink-950"
                  aria-label="Account menu"
                  aria-expanded={userOpen}
                >
                  {initials(user.firstName, user.lastName)}
                </button>
                <AnimatePresence>
                  {userOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.97 }}
                      className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/10 dark:bg-ink-900"
                    >
                      <div className="px-3 py-2.5">
                        <p className="text-sm font-semibold">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                      </div>
                      <div className="my-1 h-px bg-slate-100 dark:bg-white/5" />
                      {user.role === 'ADMIN' && (
                        <Link to="/admin" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-electric-600 hover:bg-slate-50 dark:text-electric-400 dark:hover:bg-white/5">
                          <LayoutDashboard className="h-4 w-4" /> Admin dashboard
                        </Link>
                      )}
                      <Link to="/account" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
                        <User className="h-4 w-4" /> My account
                      </Link>
                      <Link to="/account/orders" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
                        <Package className="h-4 w-4" /> Orders
                      </Link>
                      <button onClick={signOut} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/login" state={{ from: location.pathname + location.search }} className="ml-1 hidden h-9 items-center rounded-full bg-ink-950 px-4 text-sm font-semibold text-white transition hover:bg-electric-500 sm:flex dark:bg-white dark:text-ink-950 dark:hover:bg-electric-500 dark:hover:text-white">
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Mobile search */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden md:hidden">
              <div className="container-tz pb-3">
                <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mega menu */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="absolute inset-x-0 top-full hidden border-b border-slate-200 bg-white/95 shadow-xl backdrop-blur-xl lg:block dark:border-white/[0.06] dark:bg-ink-950/95"
            >
              <div className="container-tz grid grid-cols-3 gap-2 py-6 xl:grid-cols-5">
                {categories?.map((c) => (
                  <Link key={c.id} to={`/shop?category=${c.slug}`} className="group flex items-center gap-3 rounded-2xl p-3 transition hover:bg-slate-50 dark:hover:bg-white/5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-electric-500/10 text-electric-600 transition group-hover:bg-electric-500 group-hover:text-white dark:text-electric-400">
                      <CategoryIcon name={c.icon} className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{c.name}</span>
                      <span className="text-xs text-slate-500">{c.productCount} products</span>
                    </span>
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col bg-white dark:bg-ink-950"
            >
              <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-white/5">
                <Logo />
                <button onClick={() => setMobileOpen(false)} className="cursor-pointer rounded-lg p-2" aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-4">
                <Link to="/shop" className="block rounded-xl px-3 py-2.5 font-semibold">
                  Shop all
                </Link>
                <Link to="/shop?onSale=true" className="block rounded-xl px-3 py-2.5 font-semibold">
                  Deals
                </Link>
                <Link to="/wishlist" className="flex items-center gap-2 rounded-xl px-3 py-2.5 font-semibold">
                  <Heart className="h-4 w-4" /> Wishlist {wishCount > 0 && <span className="text-xs text-electric-500">({wishCount})</span>}
                </Link>
                {user && (
                  <Link to="/account" className="flex items-center gap-2 rounded-xl px-3 py-2.5 font-semibold">
                    <User className="h-4 w-4" /> My account
                  </Link>
                )}
                <p className="mt-4 mb-2 px-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">Categories</p>
                {categories?.map((c) => (
                  <Link key={c.id} to={`/shop?category=${c.slug}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
                    <CategoryIcon name={c.icon} className="h-4 w-4 text-electric-500" /> {c.name}
                  </Link>
                ))}
              </nav>
              <div className="border-t border-slate-100 p-4 dark:border-white/5">
                {user ? (
                  <button onClick={signOut} className="w-full cursor-pointer rounded-xl bg-slate-100 py-3 text-sm font-semibold dark:bg-white/10">
                    Sign out
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/login" className="rounded-xl bg-slate-100 py-3 text-center text-sm font-semibold dark:bg-white/10">
                      Sign in
                    </Link>
                    <Link to="/register" className="rounded-xl bg-electric-500 py-3 text-center text-sm font-semibold text-white">
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
