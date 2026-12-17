import { env } from '@/config/env';

import { ApiError, type ClientErrorCode } from './errors';

// The single API client (TECH_STACK §13.7). Tokens are httpOnly cookies set by the API, so every
// call sends `credentials: 'include'`. Writes always carry `Content-Type: application/json` (the
// API's CSRF guard needs it even without a body). On 401 the client refreshes ONCE — one shared
// refresh per tab, because two parallel refreshes with one token revoke the family (§3.1) — and
// retries. When the refresh fails, `onSessionExpired` listeners run (AuthGate redirects to login).

type QueryValue = string | number | boolean | undefined | null;
export type Query = Record<string, QueryValue | QueryValue[]>;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
  /** Response as a Blob (file downloads, e.g. xlsx reports). */
  blob?: boolean;
};

const NO_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/register',
  '/auth/password/forgot',
  '/auth/password/reset',
]);

let refreshInFlight: Promise<boolean> | null = null;
const expiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  expiredListeners.add(listener);
  return () => expiredListeners.delete(listener);
}

export function apiUrl(path: string, query?: Query): string {
  const url = new URL(`${env.apiBaseUrl}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    const values = Array.isArray(value) ? value : [value];
    for (const v of values) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.append(key, String(v));
    }
  }
  return url.toString();
}

/** One refresh at a time for the whole tab. */
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch(apiUrl('/auth/refresh'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as {
      statusCode?: number;
      code?: ClientErrorCode;
      message?: string;
      details?: unknown;
      requestId?: string;
    };
    return new ApiError({
      status: body.statusCode ?? res.status,
      code: body.code ?? 'UNKNOWN_ERROR',
      message: body.message ?? res.statusText,
      details: body.details,
      requestId: body.requestId,
    });
  } catch {
    return new ApiError({ status: res.status, code: 'UNKNOWN_ERROR', message: res.statusText });
  }
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const { method = 'GET', body, query, signal } = options;
  try {
    return await fetch(apiUrl(path, query), {
      method,
      credentials: 'include',
      signal,
      headers:
        method === 'GET' ? { Accept: 'application/json' } : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError({ status: 0, code: 'CLIENT_NETWORK', message: 'Network error' });
  }
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await send(path, options);

  if (res.status === 401 && !NO_REFRESH_PATHS.has(path)) {
    if (await refreshSession()) {
      res = await send(path, options);
    }
    if (res.status === 401) expiredListeners.forEach((listener) => listener());
  }

  if (!res.ok) throw await toApiError(res);
  if (options.blob) return (await res.blob()) as T;
  if (res.status === 204) return undefined as T;

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
