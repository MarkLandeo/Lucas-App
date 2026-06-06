import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncTransactionCreate, syncTransactionUpdate, syncTransactionDelete } from '@shared/api';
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
          transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }));
        syncTransactionUpdate(id, patch);
      },
      deleteTransaction: (id) => {
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }));
        syncTransactionDelete(id);
      },
      clear: () => set({ transactions: [] }),
    }),
    {
      name: 'lucas-history',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ transactions: s.transactions }),
    },
  ),
);
