import { create } from 'zustand';
import type { EntryType } from '@entities/transaction';

export type ModalStep = null | 'voice' | 1 | 2 | 'confirm';
export type VoiceTab = 'voz' | 'foto';

type RegisterState = {
  step: ModalStep;
  voiceDefaultTab: VoiceTab;
  entryType: EntryType | null;
  amount: string;
  note: string;
  method: 'voz' | 'teclear' | 'foto';
  open: (mode: 'voice' | 'manual' | 'photo') => void;
  close: () => void;
  setStep: (s: ModalStep) => void;
  setEntryType: (t: EntryType | null) => void;
  setAmount: (a: string) => void;
  setNote: (n: string) => void;
  setMethod: (m: 'voz' | 'teclear' | 'foto') => void;
};

export const useRegisterStore = create<RegisterState>((set) => ({
  step: null,
  voiceDefaultTab: 'voz',
  entryType: null,
  amount: '',
  note: '',
  method: 'voz',
  open: (mode) => {
    if (mode === 'manual') {
      set({ step: 1, entryType: null, amount: '', note: '', method: 'voz' });
    } else if (mode === 'photo') {
      set({ step: 'voice', voiceDefaultTab: 'foto', entryType: null, amount: '', note: '' });
    } else {
      set({ step: 'voice', voiceDefaultTab: 'voz', entryType: null, amount: '', note: '' });
    }
  },
  close: () => set({ step: null }),
  setStep: (step) => set({ step }),
  setEntryType: (entryType) => set({ entryType }),
  setAmount: (amount) => set({ amount }),
  setNote: (note) => set({ note }),
  setMethod: (method) => set({ method }),
}));
