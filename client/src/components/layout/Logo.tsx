import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function Logo({ className, to = '/' }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn('flex items-center gap-2.5', className)} aria-label="TECHZONE home">
      <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-ink-950 ring-1 ring-white/10 dark:bg-white/5">
        <span className="absolute inset-0 bg-gradient-to-br from-electric-500/40 to-transparent" />
        <svg viewBox="0 0 24 24" className="relative h-5 w-5" fill="none">
          <path d="M5 6h14v3h-5.5v10h-3V9H5z" fill="#fff" />
          <circle cx="18.5" cy="17.5" r="1.8" fill="#60a5fa" />
        </svg>
      </span>
      <span className="font-display text-lg font-extrabold tracking-[0.08em]">
        TECH<span className="text-electric-500">ZONE</span>
      </span>
    </Link>
  );
}
