import { create } from 'zustand';
import type { Balances } from './types';
import type { EntryTypeId } from '../../transaction/model/types';

const DEFAULT_BALANCES: Balances = {
  business: 340,
  household: 85,
  profit: 70,
  salesToday: 120,
};

type BalanceState = {
  balances: Balances;
  applyEntry: (typeId: EntryTypeId, amount: number) => void;
  reset: () => void;
};

export const useBalanceStore = create<BalanceState>((set) => ({
  balances: DEFAULT_BALANCES,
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
        b.business -= amount;
        b.household += amount;
      } else if (typeId === 'mercaderia') {
        b.business -= amount;
      }
      return { balances: b };
    }),
  reset: () => set({ balances: DEFAULT_BALANCES }),
}));
