import { useMemo } from 'react';
import { useHistoryStore } from './historyStore';

// Today's figures are derived from the transaction history — the same source the
// Historial screen reads — so the home cards and the history can never disagree.
// The balance store keeps the *lifetime* cash balances (caja/casa); only the
// "de hoy" numbers belong here, recomputed from timestamps so they reset at
// midnight instead of accumulating forever.
export type TodayStats = {
  salesToday: number;
  profitToday: number;
};

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function useTodayStats(): TodayStats {
  const transactions = useHistoryStore((s) => s.transactions);

  return useMemo(() => {
    const today = new Date();
    let salesToday = 0;
    let profitToday = 0;
    for (const tx of transactions) {
      if (!isSameDay(new Date(tx.timestamp), today)) continue;
      // Profit = ventas − gastos del negocio (mirrors the card caption and the
      // balance store's applyEntry: casa/mercadería don't change profit).
      if (tx.type === 'venta') {
        salesToday += tx.amount;
        profitToday += tx.amount;
      } else if (tx.type === 'gasto') {
        profitToday -= tx.amount;
      }
    }
    return { salesToday, profitToday };
  }, [transactions]);
}
