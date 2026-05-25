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
  setCapital: (amount: number) => void;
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
      setCapital: (amount) =>
        set(() => ({
          balances: { ...EMPTY_BALANCES, business: amount },
        })),
      resetHousehold: () =>
        set((s) => ({ balances: { ...s.balances, household: 0 } })),
      reset: () => set({ balances: EMPTY_BALANCES }),
    }),
    {
      name: 'fincoach-balance',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ balances: s.balances }),
    },
  ),
);
