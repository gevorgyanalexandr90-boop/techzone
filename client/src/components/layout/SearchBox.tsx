import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Search } from 'lucide-react';
import { useDebounce } from '@/hooks/useApi';
import { api } from '@/lib/api';
import type { Product } from '@/lib/types';
import { cn, formatPrice } from '@/lib/utils';
import { ProductImage } from '../ui/Misc';

type Suggestion = Pick<Product, 'id' | 'name' | 'slug' | 'price' | 'images'> & { category: { name: string } };

export function SearchBox({ className, autoFocus, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebounce(q, 220);
  const navigate = useNavigate();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (debounced.trim().length < 2) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    api
      .get<Suggestion[]>('/products/suggest', { q: debounced.trim() }, ctrl.signal)
      .then((r) => {
        setItems(r.data);
        setActive(-1);
      })
      .catch(() => undefined)
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [debounced]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const go = (path: string) => {
    setOpen(false);
    setQ('');
    onDone?.();
    navigate(path);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && items[active]) return go(`/product/${items[active].slug}`);
    if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div ref={wrap} className={cn('relative', className)}>
      <form onSubmit={submit} role="search">
        <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(items.length - 1, a + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(-1, a - 1));
            } else if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="Search phones, laptops, headphones…"
          aria-label="Search products"
          className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pr-10 pl-11 text-sm transition placeholder:text-slate-400 focus:border-electric-500 focus:bg-white focus:ring-4 focus:ring-electric-500/15 focus:outline-none dark:border-white/10 dark:bg-white/5 dark:focus:bg-ink-900"
        />
        {loading && <Loader2 className="absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />}
      </form>
      <AnimatePresence>
        {open && q.trim().length >= 2 && !loading && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-ink-900"
          >
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-500">No products match “{q}”</p>
            ) : (
              <ul>
                {items.map((p, i) => (
                  <li key={p.id}>
                    <button
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(`/product/${p.slug}`)}
                      className={cn('flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left transition', active === i && 'bg-slate-50 dark:bg-white/5')}
                    >
                      <ProductImage src={p.images[0]} alt={p.name} className="h-11 w-11 shrink-0 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-slate-500">{p.category.name}</p>
                      </div>
                      <span className="text-sm font-semibold">{formatPrice(p.price)}</span>
                    </button>
                  </li>
                ))}
                <li className="border-t border-slate-100 dark:border-white/5">
                  <button onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)} className="w-full cursor-pointer px-4 py-3 text-left text-sm font-semibold text-electric-600 hover:bg-slate-50 dark:text-electric-400 dark:hover:bg-white/5">
                    See all results for “{q}” →
                  </button>
                </li>
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
