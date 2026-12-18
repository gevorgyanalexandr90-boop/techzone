import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage, type ApiResponse } from '@/lib/api';

type Query = Parameters<typeof api.get>[1];

/** Fetches a GET endpoint with loading / error state and refetch support. */
export function useApi<T, M = unknown>(path: string | null, query?: Query) {
  const [data, setData] = useState<T | null>(null);
  const [meta, setMeta] = useState<M | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState<string | null>(null);
  const key = path ? `${path}?${JSON.stringify(query ?? {})}` : null;
  const ctrl = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    if (!path) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);
    setError(null);
    try {
      const res: ApiResponse<T, M> = await api.get<T, M>(path, query, c.signal);
      setData(res.data);
      setMeta(res.meta ?? null);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError(errorMessage(e));
    } finally {
      if (!c.signal.aborted) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    run();
    return () => ctrl.current?.abort();
  }, [run]);

  return { data, meta, loading, error, refetch: run, setData };
}

export function useDebounce<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
