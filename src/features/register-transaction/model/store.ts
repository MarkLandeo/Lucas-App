import { create } from 'zustand';
import type { EntryType } from '@entities/transaction';

export type ModalStep = null | 'voice' | 1 | 2 | 'confirm';
export type VoiceTab = 'voz' | 'foto';

export type OpenOptions = {
  entryType?: EntryType | null;
};

type RegisterState = {
  step: ModalStep;
  voiceDefaultTab: VoiceTab;
  entryType: EntryType | null;
  amount: string;
  note: string;
  method: 'voz' | 'teclear' | 'foto';
  open: (mode: 'voice' | 'manual' | 'photo', opts?: OpenOptions) => void;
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
  open: (mode, opts) => {
    const entryType = opts?.entryType ?? null;
    if (mode === 'manual') {
      // With a preset type (e.g. the "Gastar" button), skip the type picker and
      // go straight to the amount step; otherwise start at the picker.
      set({
        step: entryType ? 2 : 1,
        entryType,
        amount: '',
        note: '',
        method: 'teclear',
      });
    } else if (mode === 'photo') {
      set({ step: 'voice', voiceDefaultTab: 'foto', entryType, amount: '', note: '' });
    } else {
      set({ step: 'voice', voiceDefaultTab: 'voz', entryType, amount: '', note: '' });
    }
  },
  close: () => set({ step: null }),
  setStep: (step) => set({ step }),
  setEntryType: (entryType) => set({ entryType }),
  setAmount: (amount) => set({ amount }),
  setNote: (note) => set({ note }),
  setMethod: (method) => set({ method }),
}));
