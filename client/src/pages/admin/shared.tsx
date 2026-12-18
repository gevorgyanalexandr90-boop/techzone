import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useDebounce } from '@/hooks/useApi';
import { cn } from '@/lib/utils';

export function SearchInput({ value, onChange, placeholder = 'Search…', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const [draft, setDraft] = useState(value);
  const debounced = useDebounce(draft, 300);
  useEffect(() => {
    if (debounced !== value) onChange(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  useEffect(() => setDraft(value), [value]);
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="input pl-10" />
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[] }) {
  return (
    <div className="scrollbar-none flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-white/5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn('flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition', value === o.value ? 'bg-white shadow-sm dark:bg-ink-800' : 'text-slate-500 hover:text-ink-900 dark:hover:text-white')}
        >
          {o.label}
          {o.count !== undefined && <span className="rounded-full bg-slate-200 px-1.5 text-[10px] dark:bg-white/10">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export const th = 'px-4 py-3 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase';
export const td = 'px-4 py-3.5';
