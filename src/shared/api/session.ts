import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL, SYNC_ENABLED, SYNC_DEBUG } from '@shared/config';
import { useUserStore } from '@entities/user';
import { apiFetch, setAuthToken } from './client';
import { getStableDeviceId } from './deviceId';

function log(...args: unknown[]): void {
  if (SYNC_DEBUG) console.log('[Lucas][session]', ...args);
}

// Device-based identity. The app has no login UI, so on the first run we mint a
// random email + password for THIS device, register it on the backend, and cache
// the JWT. Everything the user writes is then attributed to that auto-created
// account. Credentials and token are persisted so they survive app restarts.

const CRED_KEY = 'lucas-device-cred';
const TOKEN_KEY = 'lucas-auth-token';
// Set ONLY after the backend confirms the account exists (register 201 or a 409
// "already registered"). Without this flag a failed first registration used to
// persist credentials and then forever try to LOG IN an account that was never
// created — locking the device out of sync. The flag makes us retry register.
const REG_KEY = 'lucas-device-registered';
// Set when the user explicitly logs out. While present, the app must NOT
// auto-recover this device's backend account on launch (otherwise logout would
// be undone immediately, since the credential is derived from the stable device
// id). Cleared when the user starts a new business or adopts a recovery code.
const SIGNED_OUT_KEY = 'lucas-signed-out';

// The backend runs on a free tier that spins down when idle; a cold start can
// take 30–50s. Give auth (and the warm-up ping) a generous budget so the very
// first request after install doesn't abort before the server wakes up.
const AUTH_TIMEOUT_MS = 60000;

export type Cred = { email: string; password: string };

// Salt for the device-derived password. MUST stay constant forever: changing it
// would give every reinstalled device a different password and orphan its account.
const CRED_SALT = 'lucas.device.v1.4f9c2a';

let currentToken: string | null = null;
let inflight: Promise<string | null> | null = null;

// Keep-warm bookkeeping. The backend sleeps when idle; we ping /health to wake it
// BEFORE the user needs it. These guards keep that gentle — at most one ping in
// flight and never more than once per MIN_WAKE_GAP_MS — so frequent callers (app
// resume, a keep-warm interval) can't turn it into a flood toward Render.
let lastWakeAt = 0;
let wakeInflight = false;
const MIN_WAKE_GAP_MS = 60_000;

function randomId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

async function loadCred(): Promise<Cred | null> {
  const raw = await AsyncStorage.getItem(CRED_KEY);
  return raw ? (JSON.parse(raw) as Cred) : null;
}

async function saveCred(cred: Cred): Promise<void> {
  await AsyncStorage.setItem(CRED_KEY, JSON.stringify(cred));
}

// Deterministic 32-hex-char hash (FNV-1a, doubled) of the device id + salt. Not
// cryptographic — just needs to be reproducible so a reinstalled device recreates
// the SAME password and can log back into its account.
function derivePassword(deviceId: string): string {
  const seed = `${deviceId}:${CRED_SALT}`;
  function fnv(input: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }
  return fnv(seed) + fnv('a' + seed) + fnv('b' + seed) + fnv('c' + seed);
}

// Credentials derived from a STABLE hardware id, so a wiped/reinstalled device
// re-creates the same account. Falls back to random when no stable id exists
// (iOS, some emulators) — that device just can't auto-recover after a wipe.
function deviceCred(deviceId: string): Cred {
  return {
    email: `dev-${deviceId.toLowerCase().replace(/[^a-z0-9]/g, '')}@lucas.app`,
    password: derivePassword(deviceId),
  };
}

function randomCred(): Cred {
  return {
    email: `device-${randomId()}@lucas.app`,
    password: `${randomId()}${randomId()}`,
  };
}

async function isRegistered(): Promise<boolean> {
  return (await AsyncStorage.getItem(REG_KEY)) === '1';
}

async function markRegistered(): Promise<void> {
  await AsyncStorage.setItem(REG_KEY, '1');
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
  let registered = await isRegistered();

  // Brand-new device (or a device whose first registration never completed):
  // create credentials if missing and register. We only fall through to login
  // once the account is known to exist, so a transient failure here just retries
  // registration next time instead of trying to log in a non-existent account.
  if (!cred) {
    // Brand-new install (or a wiped device): prefer a credential derived from the
    // stable device id so a reinstall on the SAME phone re-claims this account and
    // its data. Only fall back to random where no stable id is available.
    const deviceId = getStableDeviceId();
    cred = deviceId ? deviceCred(deviceId) : randomCred();
    await saveCred(cred);
    registered = false;
  }

  // CRITICAL: only create the backend account once the user has a REAL profile
  // (onboarding committed). Registering earlier stamped the account with the
  // pre-onboarding placeholder profile — which then came back on every reinstall
  // as a ghost account (the old "María Fernández / S/150" bug). Before onboarding
  // we fall through to login only: if this device already has an account
  // (reinstall / recovery) we log into it; if not, we return null and let the
  // app run onboarding, which registers the account with the real data.
  const hasRealProfile = useUserStore.getState().onboardingDone;

  if (!registered && hasRealProfile) {
    log('registering', cred.email);
    const reg = await apiFetch<{ token: string }>('/auth/register', {
      method: 'POST',
      auth: false,
      timeoutMs: AUTH_TIMEOUT_MS,
      body: { email: cred.email, password: cred.password, ...profilePayload() },
    });
    if (reg.ok) {
      await markRegistered();
      await persistToken(reg.data.token);
      log('registered ✅ token cached');
      return currentToken;
    }
    if (reg.status === 409) {
      // The account already exists (e.g. we registered before but lost the token).
      // Remember that, then log in below.
      await markRegistered();
      log('already registered, logging in');
    } else {
      // Offline / cold-start timeout / server error: keep credentials but stay
      // "unregistered" so the next attempt retries register, not login.
      log('register failed (will retry)', reg.status, reg.error);
      return null;
    }
  }

  // Account exists but we have no token — log in.
  log('logging in', cred.email);
  const login = await apiFetch<{ token: string }>('/auth/login', {
    method: 'POST',
    auth: false,
    timeoutMs: AUTH_TIMEOUT_MS,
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

/**
 * Fire-and-forget "wake up" ping. The backend sleeps when idle, so on app boot we
 * hit /health with a long timeout to spin it up BEFORE the first real write —
 * which keeps the app fully usable offline meanwhile (this never blocks the UI).
 */
export function wakeBackend(): void {
  if (!SYNC_ENABLED) return;
  // Anti-burst: skip if a ping is already running or one ran very recently. This
  // makes wakeBackend() safe to call often (boot, app resume, keep-warm tick)
  // without ever hammering the server.
  if (wakeInflight) return;
  const now = Date.now();
  if (now - lastWakeAt < MIN_WAKE_GAP_MS) return;
  lastWakeAt = now;
  wakeInflight = true;
  void apiFetch('/health', { auth: false, timeoutMs: AUTH_TIMEOUT_MS })
    .then((r) => {
      log(r.ok ? 'backend awake ✅' : 'wake ping failed (will still retry on demand)');
    })
    .finally(() => {
      wakeInflight = false;
    });
}

/** Drops the cached token (e.g. after a 401) so the next call re-authenticates. */
export async function clearSession(): Promise<void> {
  currentToken = null;
  setAuthToken(null);
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// ── Signed-out guard ──────────────────────────────────────────────────────────
/** True when the user logged out and hasn't started a new session yet. */
export async function isSignedOut(): Promise<boolean> {
  return (await AsyncStorage.getItem(SIGNED_OUT_KEY)) === '1';
}
/** Marks the device as signed out (suppresses automatic backend recovery). */
export async function markSignedOut(): Promise<void> {
  await AsyncStorage.setItem(SIGNED_OUT_KEY, '1');
}
/** Re-enables automatic recovery (called on new onboarding / recovery-code use). */
export async function clearSignedOut(): Promise<void> {
  await AsyncStorage.removeItem(SIGNED_OUT_KEY);
}

/**
 * The credential this device authenticates with, creating + persisting it if it
 * doesn't exist yet. Used to build the user's recovery code. Does NOT hit the
 * network; the account is registered lazily by ensureSession().
 */
export async function ensureDeviceCredential(): Promise<Cred> {
  let cred = await loadCred();
  if (!cred) {
    const deviceId = getStableDeviceId();
    cred = deviceId ? deviceCred(deviceId) : randomCred();
    await saveCred(cred);
  }
  return cred;
}

/**
 * Adopts a credential recovered from another install (a "recovery code"), so the
 * next ensureSession() logs into THAT account and its data can be pulled back.
 * Marks the account as already-registered (it exists) and drops any cached token
 * so the new identity takes effect immediately.
 */
export async function adoptDeviceCredential(cred: Cred): Promise<void> {
  await saveCred(cred);
  await AsyncStorage.setItem(REG_KEY, '1');
  // Adopting a recovery code is an explicit "sign back in", so lift the
  // signed-out guard and let the restore run.
  await clearSignedOut();
  await clearSession();
  inflight = null;
}
