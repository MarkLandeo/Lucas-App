import { useBalanceStore } from '@entities/balance';
import { useHistoryStore, detectCategory, type EntryTypeId } from '@entities/transaction';
import { useFiadoStore } from '@entities/fiado';

// The wake-word service can run while the app is only a background process kept
// alive by the foreground service. In that case it shares the app's JS runtime,
// so the persisted Zustand stores are already hydrated. But if Android ever spins
// up a *fresh* JS context (true headless, e.g. after a kill+restart in phase 2),
// each store starts at its EMPTY default and `persist` rehydrates asynchronously.
// Writing before rehydration finishes would clobber the saved balance with zeros.
// So we always wait for hydration before touching the stores.
type PersistedStore = {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (cb: () => void) => () => void;
  };
};

function whenHydrated(store: PersistedStore): Promise<void> {
  if (store.persist.hasHydrated()) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const unsub = store.persist.onFinishHydration(() => {
      unsub();
      resolve();
    });
  });
}

/**
 * Records a transaction from the background voice service using the exact same
 * write path as the UI (`RegisterFlow.handleVoiceSave`): apply it to the balance
 * and append it to history. Safe to call from the foreground-service task.
 */
export async function recordEntry(
  typeId: EntryTypeId,
  amount: number,
  note?: string,
): Promise<void> {
  await Promise.all([
    whenHydrated(useBalanceStore as unknown as PersistedStore),
    whenHydrated(useHistoryStore as unknown as PersistedStore),
  ]);
  useBalanceStore.getState().applyEntry(typeId, amount);
  const category = detectCategory(typeId, note) ?? undefined;
  useHistoryStore.getState().addTransaction({ type: typeId, amount, note, category });
}

/**
 * Records a credit sale (fiado) from the background voice service. A fiado isn't
 * cash yet, so it only lands in the fiado store — the balance is untouched until
 * the customer pays.
 */
export async function recordFiado(
  amount: number,
  person?: string,
  product?: string,
): Promise<void> {
  await whenHydrated(useFiadoStore as unknown as PersistedStore);
  useFiadoStore.getState().addFiado({ person: person ?? 'Sin nombre', amount, product });
}
