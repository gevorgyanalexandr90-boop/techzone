import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Headphones,
  House,
  Keyboard,
  Laptop,
  Minus,
  Monitor,
  Package,
  Plus,
  Smartphone,
  Tablet,
  Watch,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ---------- Category icon ----------
const ICONS: Record<string, LucideIcon> = { Smartphone, Laptop, Tablet, Watch, Headphones, Gamepad2, Monitor, Keyboard, House };
export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || Package;
  return <Icon className={className} />;
}
export const CATEGORY_ICON_NAMES = Object.keys(ICONS);

// ---------- Product image with graceful fallback ----------
export function ProductImage({
  src,
  alt,
  className,
  icon,
  eager,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  icon?: string | null;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(!src);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setFailed(!src);
    setLoaded(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-electric-500/10 text-slate-400 dark:from-ink-850 dark:via-ink-900 dark:to-electric-500/15 dark:text-slate-500',
          className,
        )}
        role="img"
        aria-label={alt}
      >
        <div className="@container flex h-full w-full flex-col items-center justify-center gap-2 px-2 text-center">
          <CategoryIcon name={icon} className="h-1/2 max-h-10 w-1/2 max-w-10 text-electric-500/70" />
          <span className="hidden line-clamp-2 text-xs font-semibold tracking-wide @[9rem]:block">{alt}</span>
        </div>
      </div>
    );
  }
  return (
    <div className={cn('relative overflow-hidden bg-slate-100 dark:bg-ink-850', className)}>
      {!loaded && <div className="skeleton absolute inset-0 rounded-none" />}
      <img
        src={src!}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn('h-full w-full object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')}
      />
    </div>
  );
}

// ---------- Quantity stepper ----------
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  disabled,
  size = 'md',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: 'sm' | 'md';
}) {
  const btn = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
  return (
    <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10">
      <button
        type="button"
        aria-label="Decrease quantity"
        className={cn(btn, 'flex cursor-pointer items-center justify-center rounded-l-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10')}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className={cn('min-w-9 text-center font-semibold tabular-nums', size === 'sm' ? 'text-sm' : '')}>{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        className={cn(btn, 'flex cursor-pointer items-center justify-center rounded-r-xl text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10')}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

// ---------- Pagination ----------
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const pages: (number | '…')[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  const cls =
    'flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-xl px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button className={cn(cls, 'hover:bg-slate-100 dark:hover:bg-white/10')} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="px-2 text-slate-400">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(cls, p === page ? 'bg-electric-500 text-white' : 'hover:bg-slate-100 dark:hover:bg-white/10')}
          >
            {p}
          </button>
        ),
      )}
      <button className={cn(cls, 'hover:bg-slate-100 dark:hover:bg-white/10')} disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

// ---------- Modal / Drawer ----------
export function Modal({
  open,
  onClose,
  title,
  children,
  size = 'md',
  side,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  side?: 'right';
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.div
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {side === 'right' ? (
            <motion.div
              role="dialog"
              aria-modal="true"
              className={cn('absolute top-0 right-0 flex h-full w-full flex-col bg-white shadow-2xl dark:bg-ink-900', widths[size])}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-white/10">
                <h2 className="text-lg font-semibold">{title}</h2>
                <button onClick={onClose} className="cursor-pointer rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{children}</div>
            </motion.div>
          ) : (
            <div className="absolute inset-0 flex items-end justify-center p-0 sm:items-center sm:p-4" onClick={onClose}>
              <motion.div
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
                className={cn('max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-ink-900', widths[size])}
                initial={{ opacity: 0, y: 40, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 40, scale: 0.98 }}
                transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              >
                {title && (
                  <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-4 backdrop-blur dark:border-white/10 dark:bg-ink-900/90">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <button onClick={onClose} className="cursor-pointer rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                )}
                <div className="p-6">{children}</div>
              </motion.div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}

// ---------- Confirm dialog ----------
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  loading,
  danger = true,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  loading?: boolean;
  danger?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} size="sm">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">{message}</div>
      <div className="mt-6 flex justify-end gap-3">
        <button onClick={onClose} className="h-10 cursor-pointer rounded-xl px-4 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/10">
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className={cn(
            'h-10 cursor-pointer rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-60',
            danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-electric-500 hover:bg-electric-600',
          )}
        >
          {loading ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
