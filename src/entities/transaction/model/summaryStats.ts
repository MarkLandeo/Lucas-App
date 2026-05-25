import { useMemo } from 'react';
import { useHistoryStore } from './historyStore';
import { detectCategory, type EntryCategory, type EntryCategoryId, CATEGORY_BY_ID } from './categories';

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

export type ScoreData = {
  score: number; // 0–100, starts at 0 for a brand-new user
  daysActive: number;
  totalTx: number;
  hasVentas: boolean;
  hasGastos: boolean; // business expenses (gasto or mercadería)
  separatesHousehold: boolean; // moved money to/from the home wallet
  activeLast7: number; // distinct active days in the last 7
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * A transparent 0–100 score derived entirely from the user's own history, so a
 * brand-new user starts at 0 (no more hard-coded 68) and it climbs with real,
 * consistent use. The five components reward what we actually coach:
 *   constancy (35) · how much they record (20) · recording expenses, not just
 *   sales (15) · separating business vs. home (10) · being active this week (20).
 */
export function useScore(): ScoreData {
  const transactions = useHistoryStore((s) => s.transactions);
  return useMemo(() => {
    const now = Date.now();
    const days = new Set<string>();
    const recentDays = new Set<string>();
    let hasVentas = false;
    let hasGastos = false;
    let separatesHousehold = false;

    for (const tx of transactions) {
      days.add(dayKey(tx.timestamp));
      if (now - tx.timestamp <= WEEK_MS) recentDays.add(dayKey(tx.timestamp));
      if (tx.type === 'venta') hasVentas = true;
      else if (tx.type === 'gasto' || tx.type === 'mercaderia') hasGastos = true;
      if (tx.type === 'casa' || tx.type === 'gasto_casa') separatesHousehold = true;
    }

    const daysActive = days.size;
    const totalTx = transactions.length;
    const activeLast7 = recentDays.size;

    let s = 0;
    s += Math.min(daysActive / 30, 1) * 35; // 30+ active days = full constancy
    s += Math.min(totalTx / 20, 1) * 20; // 20+ records = full volume
    if (hasVentas && hasGastos) s += 15;
    else if (hasVentas || hasGastos) s += 7;
    if (separatesHousehold) s += 10;
    s += Math.min(activeLast7 / 5, 1) * 20; // active 5 of last 7 days = full

    const score = Math.max(0, Math.min(100, Math.round(s)));
    return { score, daysActive, totalTx, hasVentas, hasGastos, separatesHousehold, activeLast7 };
  }, [transactions]);
}

export type MonthlyFinancials = {
  income: number; // ventas (entra plata al negocio)
  businessExpenses: number; // gasto + mercadería (sale plata del negocio)
  profit: number; // income - businessExpenses (ganancia del negocio)
  homeWithdrawn: number; // retiros para la casa (casa)
  homeSpent: number; // gastos de la casa (gasto_casa)
};

/**
 * This month's money flow, kept SEPARATE from the usage score: the score is
 * about constancy, this is the financial picture (ingresos vs egresos y
 * ganancia del negocio). Household movements are reported apart because they
 * aren't business costs.
 */
export function useMonthlyFinancials(): MonthlyFinancials {
  const transactions = useHistoryStore((s) => s.transactions);
  return useMemo(() => {
    const now = new Date();
    let income = 0;
    let businessExpenses = 0;
    let homeWithdrawn = 0;
    let homeSpent = 0;
    for (const tx of transactions) {
      if (!isThisMonth(tx.timestamp, now)) continue;
      if (tx.type === 'venta') income += tx.amount;
      else if (tx.type === 'gasto' || tx.type === 'mercaderia') businessExpenses += tx.amount;
      else if (tx.type === 'casa') homeWithdrawn += tx.amount;
      else if (tx.type === 'gasto_casa') homeSpent += tx.amount;
    }
    return { income, businessExpenses, profit: income - businessExpenses, homeWithdrawn, homeSpent };
  }, [transactions]);
}

export type CategorySlice = {
  category: EntryCategory;
  total: number;
  share: number; // 0–1 of total expenses, for the bar width
};

/**
 * This month's expenses grouped by category, biggest first, so the user can see
 * where the money goes (and spot, say, too much "Ocio"). Uses the stored
 * category, falling back to a keyword/type guess for older entries.
 */
export function useCategoryBreakdown(): { slices: CategorySlice[]; total: number } {
  const transactions = useHistoryStore((s) => s.transactions);
  return useMemo(() => {
    const now = new Date();
    const totals = new Map<EntryCategoryId, number>();
    let total = 0;
    for (const tx of transactions) {
      if (!isThisMonth(tx.timestamp, now)) continue;
      if (tx.type === 'venta') continue; // income isn't an expense category
      const id = tx.category ?? detectCategory(tx.type, tx.note) ?? 'otros';
      totals.set(id, (totals.get(id) ?? 0) + tx.amount);
      total += tx.amount;
    }
    const slices: CategorySlice[] = Array.from(totals.entries())
      .map(([id, amount]) => ({
        category: CATEGORY_BY_ID[id],
        total: amount,
        share: total > 0 ? amount / total : 0,
      }))
      .sort((a, b) => b.total - a.total);
    return { slices, total };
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
