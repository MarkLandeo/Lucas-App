import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

type HistoryState = {
  transactions: Transaction[];
  addTransaction: (t: Omit<Transaction, 'id' | 'timestamp'> & Partial<Pick<Transaction, 'timestamp'>>) => void;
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
      addTransaction: (t) =>
        set((s) => ({
          transactions: [
            { id: nextId(), timestamp: t.timestamp ?? Date.now(), ...t },
            ...s.transactions,
          ],
        })),
      clear: () => set({ transactions: [] }),
    }),
    {
      name: 'fincoach-history',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ transactions: s.transactions }),
    },
  ),
);
