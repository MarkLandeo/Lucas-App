import AsyncStorage from '@react-native-async-storage/async-storage';
import { SYNC_ENABLED } from '@shared/config';
import { apiFetch, type ApiResult } from './client';
import { ensureSession, clearSession } from './session';

// High-level, fire-and-forget mirroring of local writes to the backend. Every
// function here returns void and can never throw or block its caller — the local
// Zustand store is always the source of truth, this is just a background copy.

// ── Fiado id map ──────────────────────────────────────────────────────────────
// Local stores generate their own string ids; the backend returns UUIDs. To later
// mark-paid / delete a fiado on the server we remember local id → server id.
const FIADO_MAP_KEY = 'fincoach-fiado-idmap';
let fiadoMap: Record<string, string> | null = null;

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

// ── Auth wrapper ──────────────────────────────────────────────────────────────
// Ensures a device session, runs the request, and retries once if the token was
// rejected (e.g. the server's JWT secret was rotated).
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

function fire(p: Promise<unknown>): void {
  void p.catch(() => {});
}

// ── Public sync API ───────────────────────────────────────────────────────────

export function syncProfile(user: {
  name: string;
  business: string;
  category: string;
  capital: string | number;
  city?: string;
}): void {
  fire(
    authed(() =>
      apiFetch('/profile', {
        method: 'PATCH',
        body: {
          name: user.name,
          business: user.business,
          category: user.category,
          capital: Number(user.capital) || 0,
          city: user.city || undefined,
        },
      }),
    ),
  );
}

export function syncTransactionCreate(tx: {
  type: string;
  amount: number;
  note?: string;
  category?: string;
  timestamp: number;
}): void {
  fire(
    authed(() =>
      apiFetch('/transactions', {
        method: 'POST',
        body: {
          type: tx.type,
          amount: tx.amount,
          note: tx.note || undefined,
          category: tx.category || undefined,
          occurredAt: new Date(tx.timestamp).toISOString(),
        },
      }),
    ),
  );
}

export function syncFiadoCreate(fiado: {
  id: string;
  person: string;
  amount: number;
  product?: string;
  timestamp: number;
}): void {
  fire(
    (async () => {
      const res = await authed<{ id: string }>(() =>
        apiFetch('/fiados', {
          method: 'POST',
          body: {
            person: fiado.person,
            amount: fiado.amount,
            product: fiado.product || undefined,
            timestamp: new Date(fiado.timestamp).toISOString(),
          },
        }),
      );
      if (res && res.ok) {
        const map = await getFiadoMap();
        map[fiado.id] = res.data.id;
        await saveFiadoMap();
      }
    })(),
  );
}

export function syncFiadoPaid(localId: string): void {
  fire(
    (async () => {
      const map = await getFiadoMap();
      const serverId = map[localId];
      if (!serverId) return; // created offline / never synced → nothing to update
      // The app already records the matching 'venta' through addTransaction, so
      // the backend must NOT create a second one (avoids double-counting income).
      await authed(() =>
        apiFetch(`/fiados/${serverId}/paid`, {
          method: 'PATCH',
          body: { createTransaction: false },
        }),
      );
    })(),
  );
}

export function syncFiadoRemove(localId: string): void {
  fire(
    (async () => {
      const map = await getFiadoMap();
      const serverId = map[localId];
      if (!serverId) return;
      const res = await authed(() => apiFetch(`/fiados/${serverId}`, { method: 'DELETE' }));
      if (res && res.ok) {
        delete map[localId];
        await saveFiadoMap();
      }
    })(),
  );
}
