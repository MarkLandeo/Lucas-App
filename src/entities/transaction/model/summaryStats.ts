import { useMemo } from 'react';
import { useHistoryStore } from './historyStore';

// Both figures are derived from the persisted transaction history so they can
// never disagree with the Historial screen. They recompute when the store
// changes (and "this month" naturally rolls over with the calendar).

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function isThisMonth(ts: number, now: Date): boolean {
  const d = new Date(ts);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

/**
 * Number of distinct calendar days that have at least one transaction. Replaces
 * the hard-coded "23 días" on the Score and Perfil screens so a brand-new user
 * correctly sees 0.
 */
export function useDaysActive(): number {
  const transactions = useHistoryStore((s) => s.transactions);
  return useMemo(() => {
    const days = new Set<string>();
    for (const tx of transactions) days.add(dayKey(tx.timestamp));
    return days.size;
  }, [transactions]);
}

export type HouseholdStats = {
  monthWithdrawn: number; // money moved INTO the home wallet this month (casa)
  monthSpent: number; // money spent FROM the home wallet this month (gasto_casa)
};

/**
 * This month's home-wallet movement, used for the caption on the household card.
 */
export function useHouseholdStats(): HouseholdStats {
  const transactions = useHistoryStore((s) => s.transactions);
  return useMemo(() => {
    const now = new Date();
    let monthWithdrawn = 0;
    let monthSpent = 0;
    for (const tx of transactions) {
      if (!isThisMonth(tx.timestamp, now)) continue;
      if (tx.type === 'casa') monthWithdrawn += tx.amount;
      else if (tx.type === 'gasto_casa') monthSpent += tx.amount;
    }
    return { monthWithdrawn, monthSpent };
  }, [transactions]);
}
