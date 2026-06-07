import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Balances } from './types';
import type { EntryTypeId } from '../../transaction/model/types';

const EMPTY_BALANCES: Balances = {
  business: 0,
  household: 0,
  profit: 0,
  salesToday: 0,
};

type BalanceState = {
  balances: Balances;
  applyEntry: (typeId: EntryTypeId, amount: number) => void;
  revertEntry: (typeId: EntryTypeId, amount: number) => void;
  setCapital: (amount: number) => void;
  hydrate: (
    capital: number,
    transactions: Array<{ type: EntryTypeId; amount: number; timestamp: number }>,
  ) => void;
  resetHousehold: () => void;
  reset: () => void;
};

export const useBalanceStore = create<BalanceState>()(
  persist(
    (set) => ({
      balances: EMPTY_BALANCES,
      applyEntry: (typeId, amount) =>
        set((s) => {
          const b = { ...s.balances };
          if (typeId === 'venta') {
            b.business += amount;
            b.salesToday += amount;
            b.profit += amount;
          } else if (typeId === 'gasto') {
            b.business -= amount;
            b.profit -= amount;
          } else if (typeId === 'casa') {
            // Withdrawal for home: leaves the business, lands in the home wallet.
            b.business -= amount;
            b.household += amount;
          } else if (typeId === 'gasto_casa') {
            // Home/personal expense — never blocks: it comes out of the "Para mi
            // casa" fund first, and whatever the fund can't cover comes out of
            // the business cash (it's the same pocket). So the user can register
            // a home expense without having to "retirar para la casa" first, and
            // the fund never reads negative.
            const fromHome = Math.min(b.household, amount);
            b.household -= fromHome;
            b.business -= amount - fromHome;
          } else if (typeId === 'mercaderia') {
            b.business -= amount;
          }
          return { balances: b };
        }),
      // Exact inverse of applyEntry, used when a recorded entry is deleted or its
      // amount/type is corrected — without this the cash balances drifted (a
      // deleted S/70 gasto left the balance S/70 too low). venta/gasto/mercadería
      // reverse exactly; for the home-fund types we can only restore the total
      // cash (business + casa), since the original split isn't stored.
      revertEntry: (typeId, amount) =>
        set((s) => {
          const b = { ...s.balances };
          if (typeId === 'venta') {
            b.business -= amount;
            b.salesToday -= amount;
            b.profit -= amount;
          } else if (typeId === 'gasto') {
            b.business += amount;
            b.profit += amount;
          } else if (typeId === 'casa') {
            // Undo "retirar para la casa": the money goes back to the business.
            b.business += amount;
            b.household = Math.max(0, b.household - amount);
          } else if (typeId === 'gasto_casa') {
            // Restore the full amount to the business cash (the original entry may
            // have drawn partly from the home fund; that split isn't recorded).
            b.business += amount;
          } else if (typeId === 'mercaderia') {
            b.business += amount;
          }
          return { balances: b };
        }),
      setCapital: (amount) =>
        set(() => ({
          balances: { ...EMPTY_BALANCES, business: amount },
        })),
      // Rebuild the running totals from scratch after a restore: start from the
      // initial capital, then replay every transaction in chronological order
      // (mirrors applyEntry). salesToday is recomputed from TODAY's sales only, so
      // replaying the full history doesn't inflate it with old sales.
      hydrate: (capital, transactions) =>
        set(() => {
          const b: Balances = { business: capital, household: 0, profit: 0, salesToday: 0 };
          const startOfToday = new Date();
          startOfToday.setHours(0, 0, 0, 0);
          const todayMs = startOfToday.getTime();
          const ordered = [...transactions].sort((x, y) => x.timestamp - y.timestamp);
          for (const t of ordered) {
            const { type, amount } = t;
            if (type === 'venta') {
              b.business += amount;
              b.profit += amount;
              if (t.timestamp >= todayMs) b.salesToday += amount;
            } else if (type === 'gasto') {
              b.business -= amount;
              b.profit -= amount;
            } else if (type === 'casa') {
              b.business -= amount;
              b.household += amount;
            } else if (type === 'gasto_casa') {
              const fromHome = Math.min(b.household, amount);
              b.household -= fromHome;
              b.business -= amount - fromHome;
            } else if (type === 'mercaderia') {
              b.business -= amount;
            }
          }
          return { balances: b };
        }),
      resetHousehold: () =>
        set((s) => ({ balances: { ...s.balances, household: 0 } })),
      reset: () => set({ balances: EMPTY_BALANCES }),
    }),
    {
      name: 'lucas-balance',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ balances: s.balances }),
    },
  ),
);
