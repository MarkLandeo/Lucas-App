import { API_URL, SYNC_DEBUG } from '@shared/config';

// Low-level HTTP client. Always resolves (never throws) so callers in the sync
// layer can stay fire-and-forget and the UI never sees a rejected promise.

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

// Default per-request budget. Auth/warm-up calls override this with a much longer
// value because the backend runs on a free tier that "sleeps" and can take 30–50s
// to cold-start — a short timeout there is what silently broke first-run sync.
const TIMEOUT_MS = 15000;

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

type FetchOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Attach the bearer token. Disable for /auth/register and /auth/login. */
  auth?: boolean;
  /** Override the abort timeout (ms). Use a long value for auth/cold-start calls. */
  timeoutMs?: number;
};

export async function apiFetch<T = unknown>(
  path: string,
  opts: FetchOptions = {},
): Promise<ApiResult<T>> {
  const { method = 'GET', body, auth = true, timeoutMs = TIMEOUT_MS } = opts;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    const json = text ? JSON.parse(text) : null;

    if (SYNC_DEBUG) {
      const tag = res.ok ? '✅' : '⚠️';
      console.log(`[Lucas] ${tag} ${method} ${path} → ${res.status}`, res.ok ? '' : json?.error ?? '');
    }

    if (!res.ok) {
      return { ok: false, status: res.status, error: json?.error ?? res.statusText };
    }
    return { ok: true, data: json as T };
  } catch (e) {
    // Network error / timeout / abort — treated as a soft failure (status 0).
    if (SYNC_DEBUG) {
      console.log(`[Lucas] ❌ ${method} ${path} → network error:`, (e as Error)?.message);
    }
    return { ok: false, status: 0, error: (e as Error)?.message ?? 'network error' };
  } finally {
    clearTimeout(timer);
  }
}
