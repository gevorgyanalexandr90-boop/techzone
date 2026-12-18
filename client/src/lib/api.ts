import { useAuth } from '@/store/auth';

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiResponse<T, M = unknown> {
  success: boolean;
  data: T;
  meta: M;
  message?: string;
  [key: string]: unknown;
}

type Query = Record<string, string | number | boolean | undefined | null | string[]>;

export function toQuery(params?: Query) {
  if (!params) return '';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) continue;
    sp.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

async function request<T, M = unknown>(
  method: string,
  path: string,
  body?: unknown,
  opts: { query?: Query; signal?: AbortSignal } = {},
): Promise<ApiResponse<T, M>> {
  const token = useAuth.getState().token;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}${toQuery(opts.query)}`, {
      method,
      headers,
      credentials: 'include',
      signal: opts.signal,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError(0, 'Unable to reach the server. Check your connection and try again.');
  }

  const payload = await res.json().catch(() => ({}) as Record<string, unknown>);
  if (!res.ok) {
    if (res.status === 401 && token) useAuth.getState().clear();
    throw new ApiError(res.status, (payload.message as string) || `Request failed (${res.status})`, payload.errors as Record<string, string>);
  }
  return payload as ApiResponse<T, M>;
}

export const api = {
  get: <T, M = unknown>(path: string, query?: Query, signal?: AbortSignal) => request<T, M>('GET', path, undefined, { query, signal }),
  post: <T, M = unknown>(path: string, body?: unknown) => request<T, M>('POST', path, body ?? {}),
  put: <T, M = unknown>(path: string, body?: unknown) => request<T, M>('PUT', path, body ?? {}),
  patch: <T, M = unknown>(path: string, body?: unknown) => request<T, M>('PATCH', path, body ?? {}),
  delete: <T, M = unknown>(path: string) => request<T, M>('DELETE', path),
  upload: <T>(path: string, form: FormData) => request<T>('POST', path, form),
};

export const errorMessage = (e: unknown) =>
  e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Something went wrong';
