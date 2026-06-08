import AsyncStorage from '@react-native-async-storage/async-storage';
import { SYNC_ENABLED, SYNC_DEBUG } from '@shared/config';
import { apiFetch, type ApiResult } from './client';
import { ensureSession, clearSession } from './session';

// High-level mirroring of local writes to the backend. The local Zustand stores
// are ALWAYS the source of truth; this is a best-effort background copy that must
// never throw or block its caller.
//
// To survive being offline (or the backend cold-starting), every mutation is
// appended to a persisted OUTBOX and a flush is kicked. The flush drains the
// queue in order whenever a session is available; entries that can't be sent yet
// stay queued and are retried on the next flush / app launch. This is what makes
// the app offline-first AND eventually consistent with the DB.

function log(...args: unknown[]): void {
  if (SYNC_DEBUG) console.log('[Lucas][sync]', ...args);
}

// ── Local id → server id maps ───────────────────────────────────────────────
// Local stores generate their own string ids; the backend returns UUIDs. We
// remember the mapping so later update / paid / delete can target the right row.
const FIADO_MAP_KEY = 'lucas-fiado-idmap';
const TX_MAP_KEY = 'lucas-tx-idmap';
let fiadoMap: Record<string, string> | null = null;
let txMap: Record<string, string> | null = null;

async function getFiadoMap(): Promise<Record<string, string>> {
  if (!fiadoMap) {
    const raw = await AsyncStorage.getItem(FIADO_MAP_KEY);
    fiadoMap = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  }
  return fiadoMap;
}
async function saveFiadoMap(): Promise<void> {
  if (fiadoMap) await AsyncStorage.setItem(FIADO_MAP_KEY, JSON.stringify(fiadoMap));
}
async function getTxMap(): Promise<Record<string, string>> {
  if (!txMap) {
    const raw = await AsyncStorage.getItem(TX_MAP_KEY);
    txMap = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  }
  return txMap;
}

/**
 * Seeds the local→server id maps after a restore. The restored rows reuse the
 * server's own ids as their local ids, so each maps to itself — that's what lets
 * a later edit/delete/paid on a restored row hit the correct backend row.
 */
export async function setRestoredIdMaps(txIds: string[], fiadoIds: string[]): Promise<void> {
  txMap = Object.fromEntries(txIds.map((id) => [id, id]));
  fiadoMap = Object.fromEntries(fiadoIds.map((id) => [id, id]));
  await AsyncStorage.setItem(TX_MAP_KEY, JSON.stringify(txMap));
  await AsyncStorage.setItem(FIADO_MAP_KEY, JSON.stringify(fiadoMap));
}

/**
 * Clears the in-memory sync caches (id maps + outbox). Used by logout so a new
 * session doesn't keep serving the previous account's queued ops / id mappings
 * from memory after their AsyncStorage keys have been removed.
 */
export function resetSyncCaches(): void {
  txMap = null;
  fiadoMap = null;
  outbox = null;
}
async function saveTxMap(): Promise<void> {
  if (txMap) await AsyncStorage.setItem(TX_MAP_KEY, JSON.stringify(txMap));
}

// ── Outbox ──────────────────────────────────────────────────────────────────
type ProfileBody = { name: string; business: string; category: string; capital: number; city?: string };
type TxCreateBody = { type: string; amount: number; note?: string; category?: string; occurredAt: string };
type TxUpdateBody = { type?: string; amount?: number; note?: string; category?: string; occurredAt?: string };
type FiadoCreateBody = { person: string; amount: number; product?: string; timestamp: string };
type FiadoUpdateBody = { person?: string; amount?: number; product?: string };

type Op =
  | { id: string; k: 'profile'; body: ProfileBody }
  | { id: string; k: 'tx.create'; localId: string; body: TxCreateBody }
  | { id: string; k: 'tx.update'; localId: string; body: TxUpdateBody }
  | { id: string; k: 'tx.delete'; localId: string }
  | { id: string; k: 'fiado.create'; localId: string; body: FiadoCreateBody }
  | { id: string; k: 'fiado.update'; localId: string; body: FiadoUpdateBody }
  | { id: string; k: 'fiado.paid'; localId: string }
  | { id: string; k: 'fiado.remove'; localId: string };

const OUTBOX_KEY = 'lucas-sync-outbox';
let outbox: Op[] | null = null;

async function getOutbox(): Promise<Op[]> {
  if (!outbox) {
    const raw = await AsyncStorage.getItem(OUTBOX_KEY);
    outbox = raw ? (JSON.parse(raw) as Op[]) : [];
  }
  return outbox;
}
async function saveOutbox(q: Op[]): Promise<void> {
  outbox = q;
  await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(q));
}

function opId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

// Enqueue + trigger a flush. Fire-and-forget; never throws.
function enqueue(op: Op): void {
  if (!SYNC_ENABLED) return;
  void (async () => {
    try {
      const q = await getOutbox();
      // Collapse repeated profile pushes to just the latest — only the final
      // state matters and the backend PATCH is idempotent.
      const next = op.k === 'profile' ? q.filter((o) => o.k !== 'profile') : q.slice();
      next.push(op);
      await saveOutbox(next);
      flushOutbox();
    } catch (e) {
      log('enqueue failed', (e as Error)?.message);
    }
  })();
}

// ── Auth wrapper ──────────────────────────────────────────────────────────────
// Ensures a device session, runs the request, and retries once if the token was
// rejected (e.g. the server's JWT secret was rotated). Returns null when there is
// no session yet (offline / cold start) so the caller keeps the op queued.
async function authed<T>(call: () => Promise<ApiResult<T>>): Promise<ApiResult<T> | null> {
  if (!SYNC_ENABLED) return null;
  const token = await ensureSession();
  if (!token) return null;

  let res = await call();
  if (!res.ok && res.status === 401) {
    await clearSession();
    const fresh = await ensureSession();
    if (!fresh) return res;
    res = await call();
  }
  return res;
}

type StepResult = 'ok' | 'retry' | 'drop';

// Decide what to do with a request result:
//  - no session / network / server error / auth → transient, retry later
//  - 2xx → done
//  - other 4xx (400/404/422) → permanent, drop the op so the queue can advance
function classify<T>(res: ApiResult<T> | null): StepResult {
  if (!res) return 'retry';
  if (res.ok) return 'ok';
  if (res.status === 0 || res.status === 401 || res.status === 408 || res.status === 429 || res.status >= 500) {
    return 'retry';
  }
  return 'drop';
}

async function perform(op: Op): Promise<StepResult> {
  switch (op.k) {
    case 'profile': {
      const res = await authed(() => apiFetch('/profile', { method: 'PATCH', body: op.body }));
      return classify(res);
    }
    case 'tx.create': {
      const res = await authed<{ id: string }>(() =>
        apiFetch('/transactions', { method: 'POST', body: op.body }),
      );
      if (res && res.ok) {
        (await getTxMap())[op.localId] = res.data.id;
        await saveTxMap();
        return 'ok';
      }
      return classify(res);
    }
    case 'tx.update': {
      const serverId = (await getTxMap())[op.localId];
      if (!serverId) return 'drop'; // create never synced → nothing to target
      const res = await authed(() =>
        apiFetch(`/transactions/${serverId}`, { method: 'PUT', body: op.body }),
      );
      return classify(res);
    }
    case 'tx.delete': {
      const serverId = (await getTxMap())[op.localId];
      if (!serverId) return 'drop';
      const res = await authed(() => apiFetch(`/transactions/${serverId}`, { method: 'DELETE' }));
      if (res && res.ok) {
        delete (await getTxMap())[op.localId];
        await saveTxMap();
      }
      return classify(res);
    }
    case 'fiado.create': {
      const res = await authed<{ id: string }>(() =>
        apiFetch('/fiados', { method: 'POST', body: op.body }),
      );
      if (res && res.ok) {
        (await getFiadoMap())[op.localId] = res.data.id;
        await saveFiadoMap();
        return 'ok';
      }
      return classify(res);
    }
    case 'fiado.update': {
      const serverId = (await getFiadoMap())[op.localId];
      if (!serverId) return 'drop'; // create never synced → nothing to target
      const res = await authed(() =>
        apiFetch(`/fiados/${serverId}`, { method: 'PATCH', body: op.body }),
      );
      return classify(res);
    }
    case 'fiado.paid': {
      const serverId = (await getFiadoMap())[op.localId];
      if (!serverId) return 'drop';
      // The app already records the matching 'venta' through addTransaction, so
      // the backend must NOT create a second one (avoids double-counting income).
      const res = await authed(() =>
        apiFetch(`/fiados/${serverId}/paid`, { method: 'PATCH', body: { createTransaction: false } }),
      );
      return classify(res);
    }
    case 'fiado.remove': {
      const serverId = (await getFiadoMap())[op.localId];
      if (!serverId) return 'drop';
      const res = await authed(() => apiFetch(`/fiados/${serverId}`, { method: 'DELETE' }));
      if (res && res.ok) {
        delete (await getFiadoMap())[op.localId];
        await saveFiadoMap();
      }
      return classify(res);
    }
  }
}

let flushing = false;

/**
 * Drains the outbox in order. Stops at the first op that can't be sent yet
 * (offline / cold start) and leaves it — plus everything after it — queued for
 * the next flush, preserving ordering (e.g. a fiado is created before it's paid).
 * Safe to call often; concurrent calls are coalesced.
 */
export function flushOutbox(): void {
  if (!SYNC_ENABLED || flushing) return;
  flushing = true;
  void (async () => {
    try {
      const q = await getOutbox();
      while (q.length > 0) {
        const result = await perform(q[0]);
        if (result === 'retry') break;
        if (SYNC_DEBUG && result === 'drop') log('dropping op', q[0].k, q[0]);
        q.shift();
        await saveOutbox(q);
      }
    } catch (e) {
      log('flush error', (e as Error)?.message);
    } finally {
      flushing = false;
    }
  })();
}

// ── Public sync API ───────────────────────────────────────────────────────────

export function syncProfile(user: {
  name: string;
  business: string;
  category: string;
  capital: string | number;
  city?: string;
}): void {
  enqueue({
    id: opId(),
    k: 'profile',
    body: {
      name: user.name,
      business: user.business,
      category: user.category,
      capital: Number(user.capital) || 0,
      city: user.city || undefined,
    },
  });
}

export function syncTransactionCreate(tx: {
  id: string;
  type: string;
  amount: number;
  note?: string;
  category?: string;
  timestamp: number;
}): void {
  enqueue({
    id: opId(),
    k: 'tx.create',
    localId: tx.id,
    body: {
      type: tx.type,
      amount: tx.amount,
      note: tx.note || undefined,
      category: tx.category || undefined,
      occurredAt: new Date(tx.timestamp).toISOString(),
    },
  });
}

export function syncTransactionUpdate(
  localId: string,
  patch: { type?: string; amount?: number; note?: string; category?: string; timestamp?: number },
): void {
  const body: TxUpdateBody = {};
  if (patch.type !== undefined) body.type = patch.type;
  if (patch.amount !== undefined) body.amount = patch.amount;
  if (patch.note !== undefined) body.note = patch.note;
  if (patch.category !== undefined) body.category = patch.category;
  if (patch.timestamp !== undefined) body.occurredAt = new Date(patch.timestamp).toISOString();
  enqueue({ id: opId(), k: 'tx.update', localId, body });
}

export function syncTransactionDelete(localId: string): void {
  enqueue({ id: opId(), k: 'tx.delete', localId });
}

export function syncFiadoCreate(fiado: {
  id: string;
  person: string;
  amount: number;
  product?: string;
  timestamp: number;
}): void {
  enqueue({
    id: opId(),
    k: 'fiado.create',
    localId: fiado.id,
    body: {
      person: fiado.person,
      amount: fiado.amount,
      product: fiado.product || undefined,
      timestamp: new Date(fiado.timestamp).toISOString(),
    },
  });
}

export function syncFiadoUpdate(
  localId: string,
  patch: { person?: string; amount?: number; product?: string },
): void {
  const body: FiadoUpdateBody = {};
  if (patch.person !== undefined) body.person = patch.person;
  if (patch.amount !== undefined) body.amount = patch.amount;
  if (patch.product !== undefined) body.product = patch.product;
  enqueue({ id: opId(), k: 'fiado.update', localId, body });
}

export function syncFiadoPaid(localId: string): void {
  enqueue({ id: opId(), k: 'fiado.paid', localId });
}

export function syncFiadoRemove(localId: string): void {
  enqueue({ id: opId(), k: 'fiado.remove', localId });
}
