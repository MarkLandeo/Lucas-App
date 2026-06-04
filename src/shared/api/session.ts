import AsyncStorage from '@react-native-async-storage/async-storage';
import { SYNC_ENABLED, SYNC_DEBUG } from '@shared/config';
import { useUserStore } from '@entities/user';
import { apiFetch, setAuthToken } from './client';

function log(...args: unknown[]): void {
  if (SYNC_DEBUG) console.log('[FinCoach][session]', ...args);
}

// Device-based identity. The app has no login UI, so on the first run we mint a
// random email + password for THIS device, register it on the backend, and cache
// the JWT. Everything the user writes is then attributed to that auto-created
// account. Credentials and token are persisted so they survive app restarts.

const CRED_KEY = 'fincoach-device-cred';
const TOKEN_KEY = 'fincoach-auth-token';

type Cred = { email: string; password: string };

let currentToken: string | null = null;
let inflight: Promise<string | null> | null = null;

function randomId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

async function loadCred(): Promise<Cred | null> {
  const raw = await AsyncStorage.getItem(CRED_KEY);
  return raw ? (JSON.parse(raw) as Cred) : null;
}

async function makeCred(): Promise<Cred> {
  const cred: Cred = {
    email: `device-${randomId()}@fincoach.app`,
    password: `${randomId()}${randomId()}`,
  };
  await AsyncStorage.setItem(CRED_KEY, JSON.stringify(cred));
  return cred;
}

// The profile the backend needs at registration time, read live from the store
// so onboarding data (name, business, capital, city…) is sent if it's ready.
function profilePayload() {
  const u = useUserStore.getState().user;
  return {
    name: u.name,
    business: u.business,
    category: u.category,
    capital: Number(u.capital) || 0,
    city: u.city || undefined,
  };
}

async function persistToken(token: string): Promise<void> {
  currentToken = token;
  setAuthToken(token);
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

async function authenticate(): Promise<string | null> {
  if (!SYNC_ENABLED) return null;

  // Warm start: reuse a token saved from a previous launch.
  const saved = await AsyncStorage.getItem(TOKEN_KEY);
  if (saved) {
    currentToken = saved;
    setAuthToken(saved);
    log('reusing saved token');
    return saved;
  }

  let cred = await loadCred();

  // Brand-new device: create credentials and register with whatever profile we
  // have so far. A failure here (offline) is fine — we retry on the next call.
  if (!cred) {
    cred = await makeCred();
    log('new device, registering', cred.email);
    const reg = await apiFetch<{ token: string }>('/auth/register', {
      method: 'POST',
      auth: false,
      body: { email: cred.email, password: cred.password, ...profilePayload() },
    });
    if (reg.ok) {
      await persistToken(reg.data.token);
      log('registered ✅ token cached');
      return currentToken;
    }
    // If the email somehow already exists (409), fall through to login below.
    if (reg.status !== 409) {
      log('register failed', reg.status, reg.error);
      return null;
    }
  }

  // Have credentials but no token — log in.
  log('logging in', cred.email);
  const login = await apiFetch<{ token: string }>('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: cred.email, password: cred.password },
  });
  if (login.ok) {
    await persistToken(login.data.token);
    log('logged in ✅ token cached');
    return currentToken;
  }
  log('login failed', login.status, login.error);
  return null;
}

/**
 * Returns a valid bearer token for this device, establishing the session on the
 * first call. Concurrent callers share one in-flight request. Resolves to null
 * if sync is disabled or the device is offline (callers then no-op gracefully).
 */
export function ensureSession(): Promise<string | null> {
  if (currentToken) return Promise.resolve(currentToken);
  if (!inflight) {
    inflight = authenticate().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

/** Drops the cached token (e.g. after a 401) so the next call re-authenticates. */
export async function clearSession(): Promise<void> {
  currentToken = null;
  setAuthToken(null);
  await AsyncStorage.removeItem(TOKEN_KEY);
}
