import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncTransactionCreate, syncTransactionUpdate, syncTransactionDelete } from '@shared/api';
import { useBalanceStore } from '@entities/balance';
import type { EntryTypeId } from './types';
import type { EntryCategoryId } from './categories';

export type Transaction = {
  id: string;
  type: EntryTypeId;
  amount: number;
  note?: string;
  category?: EntryCategoryId;
  timestamp: number;
};

// Fields the user can correct after the fact. Type/amount are included because
// the most damaging mistakes are a wrong amount or category (e.g. dictating 70
// instead of 7) — leaving them uneditable forced inconsistent balances.
export type TransactionPatch = Partial<Pick<Transaction, 'type' | 'amount' | 'note' | 'category'>>;

type HistoryState = {
  transactions: Transaction[];
  addTransaction: (t: Omit<Transaction, 'id' | 'timestamp'> & Partial<Pick<Transaction, 'timestamp'>>) => void;
  updateTransaction: (id: string, patch: TransactionPatch) => void;
  deleteTransaction: (id: string) => void;
  replaceAll: (transactions: Transaction[]) => void;
  clear: () => void;
};

let counter = 0;
function nextId() {
  counter += 1;
  return `${Date.now()}-${counter}`;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      transactions: [],
      addTransaction: (t) => {
        const tx = { id: nextId(), timestamp: t.timestamp ?? Date.now(), ...t };
        set((s) => ({ transactions: [tx, ...s.transactions] }));
        // Best-effort mirror to the backend; never blocks or breaks the local add.
        syncTransactionCreate(tx);
      },
      updateTransaction: (id, patch) => {
        set((s) => ({
          transactions: s.transactions.map((t) => {
            if (t.id !== id) return t;
            const updated = { ...t, ...patch };
            // Keep the cash balances in step with the correction: undo the old
            // entry's effect and apply the new one. (Only matters when type or
            // amount changed; reverting + re-applying the same values is a no-op.)
            if (patch.type !== undefined || patch.amount !== undefined) {
              const balance = useBalanceStore.getState();
              balance.revertEntry(t.type, t.amount);
              balance.applyEntry(updated.type, updated.amount);
            }
            return updated;
          }),
        }));
        syncTransactionUpdate(id, patch);
      },
      deleteTransaction: (id) => {
        set((s) => {
          const tx = s.transactions.find((t) => t.id === id);
          // Reverse the deleted entry's impact on the balances (e.g. deleting a
          // S/70 gasto must give the S/70 back), otherwise the balance drifts.
          if (tx) useBalanceStore.getState().revertEntry(tx.type, tx.amount);
          return { transactions: s.transactions.filter((t) => t.id !== id) };
        });
        syncTransactionDelete(id);
      },
      // Overwrite the whole list with rows pulled from the backend during a
      // restore. Deliberately does NOT sync — these already exist on the server.
      replaceAll: (transactions) => set({ transactions }),
      clear: () => set({ transactions: [] }),
    }),
    {
      name: 'lucas-history',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ transactions: s.transactions }),
    },
  ),
);
