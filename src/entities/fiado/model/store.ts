import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncFiadoCreate, syncFiadoPaid, syncFiadoRemove } from '@shared/api';

// A "fiado" is a sale on credit: the user handed over a product and the customer
// still owes the money. It is NOT cash yet, so it doesn't touch the business
// balance until it's marked as paid (which is when it becomes a real sale).
export type Fiado = {
  id: string;
  person: string;
  amount: number;
  product?: string;
  timestamp: number;
  paid: boolean;
  paidAt?: number;
};

type FiadoState = {
  fiados: Fiado[];
  addFiado: (f: { person: string; amount: number; product?: string }) => void;
  markPaid: (id: string) => void;
  unmarkPaid: (id: string) => void;
  removeFiado: (id: string) => void;
  clear: () => void;
};

let counter = 0;
function nextId() {
  counter += 1;
  return `${Date.now()}-${counter}`;
}

export const useFiadoStore = create<FiadoState>()(
  persist(
    (set) => ({
      fiados: [],
      addFiado: (f) => {
        const fiado: Fiado = {
          id: nextId(),
          person: f.person.trim() || 'Sin nombre',
          amount: f.amount,
          product: f.product?.trim() || undefined,
          timestamp: Date.now(),
          paid: false,
        };
        set((s) => ({ fiados: [fiado, ...s.fiados] }));
        // Best-effort mirror; stores the backend id so paid/remove can target it.
        syncFiadoCreate(fiado);
      },
      markPaid: (id) => {
        set((s) => ({
          fiados: s.fiados.map((f) =>
            f.id === id ? { ...f, paid: true, paidAt: Date.now() } : f,
          ),
        }));
        syncFiadoPaid(id);
      },
      unmarkPaid: (id) =>
        set((s) => ({
          fiados: s.fiados.map((f) =>
            f.id === id ? { ...f, paid: false, paidAt: undefined } : f,
          ),
        })),
      removeFiado: (id) => {
        set((s) => ({ fiados: s.fiados.filter((f) => f.id !== id) }));
        syncFiadoRemove(id);
      },
      clear: () => set({ fiados: [] }),
    }),
    {
      name: 'fincoach-fiados',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ fiados: s.fiados }),
    },
  ),
);
