import { useEffect, useState } from 'react';
import { useBalanceStore } from '@entities/balance';
import { useUserStore } from '@entities/user';
import { useHistoryStore } from '@entities/transaction';

// Persisted stores whose AsyncStorage state must finish loading before we can
// decide the initial route. Rendering the navigator earlier flashes the Splash.
const persistedStores = [useBalanceStore, useUserStore, useHistoryStore];

function allHydrated(): boolean {
  return persistedStores.every((s) => s.persist.hasHydrated());
}

export function useHydration(): boolean {
  const [hydrated, setHydrated] = useState(allHydrated);

  useEffect(() => {
    if (hydrated) return;
    const update = () => {
      if (allHydrated()) setHydrated(true);
    };
    const unsubs = persistedStores.map((s) => s.persist.onFinishHydration(update));
    update();
    return () => unsubs.forEach((u) => u());
  }, [hydrated]);

  return hydrated;
}
