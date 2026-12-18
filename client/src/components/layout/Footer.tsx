import { Link } from 'react-router-dom';
import { CreditCard, Headphones, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import type { Category } from '@/lib/types';
import { Logo } from './Logo';

const perks = [
  { icon: Truck, title: 'Free shipping', text: 'On every order over $99' },
  { icon: RotateCcw, title: '30-day returns', text: 'Hassle-free, no questions asked' },
  { icon: ShieldCheck, title: '2-year warranty', text: 'On all electronics we sell' },
  { icon: Headphones, title: 'Expert support', text: 'Real people, 7 days a week' },
];

export function Footer() {
  const { data: categories } = useApi<Category[]>('/categories');
  return (
    <footer className="mt-24 border-t border-slate-200 bg-slate-50 dark:border-white/[0.06] dark:bg-ink-900/40">
      <div className="container-tz grid grid-cols-2 gap-6 border-b border-slate-200 py-10 lg:grid-cols-4 dark:border-white/[0.06]">
        {perks.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-electric-500/10 text-electric-600 dark:text-electric-400">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-slate-500">{text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="container-tz grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Premium electronics, curated by enthusiasts. From flagship smartphones to smart homes, we bring you the latest tech with service you can trust.
          </p>
          <div className="mt-6 flex items-center gap-2 text-slate-400">
            <CreditCard className="h-5 w-5" />
            <span className="text-xs">Visa · Mastercard · PayPal · Bank transfer · Cash on delivery</span>
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Shop</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500 dark:text-slate-400">
            {categories?.slice(0, 6).map((c) => (
              <li key={c.id}>
                <Link to={`/shop?category=${c.slug}`} className="hover:text-electric-500">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Account</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500 dark:text-slate-400">
            <li><Link to="/account" className="hover:text-electric-500">My profile</Link></li>
            <li><Link to="/account/orders" className="hover:text-electric-500">Order history</Link></li>
            <li><Link to="/account/addresses" className="hover:text-electric-500">Saved addresses</Link></li>
            <li><Link to="/wishlist" className="hover:text-electric-500">Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-electric-500">Cart</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Discover</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500 dark:text-slate-400">
            <li><Link to="/shop?sort=newest" className="hover:text-electric-500">New arrivals</Link></li>
            <li><Link to="/shop?sort=popular" className="hover:text-electric-500">Best sellers</Link></li>
            <li><Link to="/shop?onSale=true" className="hover:text-electric-500">Deals</Link></li>
            <li><Link to="/shop?featured=true" className="hover:text-electric-500">Featured</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 dark:border-white/[0.06]">
        <div className="container-tz flex flex-col items-center justify-between gap-2 py-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} TECHZONE. All rights reserved.</p>
          <p>Prices in USD. Taxes calculated at checkout.</p>
        </div>
      </div>
    </footer>
  );
}
