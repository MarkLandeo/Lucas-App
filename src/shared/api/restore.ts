import { SYNC_ENABLED, SYNC_DEBUG } from '@shared/config';
import { apiFetch } from './client';
import { ensureSession } from './session';
import { setRestoredIdMaps } from './sync';
import { useUserStore } from '@entities/user';
import { useHistoryStore, type Transaction, type EntryTypeId } from '@entities/transaction';
import { useFiadoStore, type Fiado } from '@entities/fiado';
import { useBalanceStore } from '@entities/balance';

// Pulls a device's data back from the backend and rehydrates the local stores —
// the missing half of the sync layer (which otherwise only pushes). Used on a
// fresh install whose account already has data: automatically when the device id
// re-claims the account, or after the user pastes a recovery code.
//
// The local stores are normally the source of truth; this runs ONLY when they're
// empty, so it can never clobber data the user already has on this device.

function log(...args: unknown[]): void {
  if (SYNC_DEBUG) console.log('[Lucas][restore]', ...args);
}

// The backend free tier can cold-start (~30–50s), so give the restore calls the
// same generous budget as auth instead of the default 15s.
const RESTORE_TIMEOUT_MS = 60000;

type ServerProfile = { name: string; business: string; category: string; capital: number; city: string | null };
type ServerTx = { id: string; type: string; amount: number; note: string | null; category: string | null; occurredAt: string };
type ServerFiado = { id: string; person: string; amount: number; product: string | null; timestamp: string; paid: boolean; paidAt: string | null };

/** True when there is nothing locally yet, so a restore is safe to attempt. */
export function localStoresAreEmpty(): boolean {
  return (
    useHistoryStore.getState().transactions.length === 0 &&
    useFiadoStore.getState().fiados.length === 0 &&
    !useUserStore.getState().onboardingDone
  );
}

async function fetchAllTransactions(): Promise<ServerTx[] | null> {
  const all: ServerTx[] = [];
  for (let page = 1; ; page++) {
    const res = await apiFetch<{ items: ServerTx[] }>(`/transactions?page=${page}&limit=100`, {
      timeoutMs: RESTORE_TIMEOUT_MS,
    });
    if (!res.ok) return all.length ? all : null;
    all.push(...res.data.items);
    if (res.data.items.length < 100) break;
  }
  return all;
}

/**
 * Attempts to restore this device's account from the backend. Returns true only
 * when real data was pulled and the stores were rehydrated (so the caller can
 * route the user straight into the app). Safe to call when offline — it just
 * returns false and the app continues to onboarding.
 */
export async function restoreFromBackend(): Promise<boolean> {
  if (!SYNC_ENABLED) return false;

  const token = await ensureSession();
  if (!token) {
    log('no session (offline / cold start) — skipping');
    return false;
  }

  const [meRes, txs, fiadosRes] = await Promise.all([
    apiFetch<ServerProfile>('/auth/me', { timeoutMs: RESTORE_TIMEOUT_MS }),
    fetchAllTransactions(),
    apiFetch<{ items: ServerFiado[] }>('/fiados', { timeoutMs: RESTORE_TIMEOUT_MS }),
  ]);

  const serverTxs = txs ?? [];
  const serverFiados = fiadosRes.ok ? fiadosRes.data.items : [];

  // Nothing to restore (a genuinely new account): let normal onboarding run.
  if (serverTxs.length === 0 && serverFiados.length === 0) {
    log('account has no data — fresh user');
    return false;
  }

  // Reuse the server ids as local ids so the id-maps below can target them.
  const localTxs: Transaction[] = serverTxs.map((t) => ({
    id: t.id,
    type: t.type as EntryTypeId,
    amount: t.amount,
    note: t.note ?? undefined,
    category: (t.category ?? undefined) as Transaction['category'],
    timestamp: new Date(t.occurredAt).getTime(),
  }));
  const localFiados: Fiado[] = serverFiados.map((f) => ({
    id: f.id,
    person: f.person,
    amount: f.amount,
    product: f.product ?? undefined,
    timestamp: new Date(f.timestamp).getTime(),
    paid: f.paid,
    paidAt: f.paidAt ? new Date(f.paidAt).getTime() : undefined,
  }));

  useHistoryStore.getState().replaceAll(localTxs);
  useFiadoStore.getState().replaceAll(localFiados);

  const capital = meRes.ok ? meRes.data.capital : 0;
  useBalanceStore.getState().hydrate(capital, localTxs);

  if (meRes.ok) {
    useUserStore.getState().hydrateFromServer({
      name: meRes.data.name,
      business: meRes.data.business,
      category: meRes.data.category,
      capital: String(meRes.data.capital),
      city: meRes.data.city ?? '',
    });
  }

  await setRestoredIdMaps(
    localTxs.map((t) => t.id),
    localFiados.map((f) => f.id),
  );

  log(`restored ${localTxs.length} tx + ${localFiados.length} fiados ✅`);
  return true;
}
