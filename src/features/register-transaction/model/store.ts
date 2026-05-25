import { create } from 'zustand';
import { detectCategory, type EntryType, type EntryCategoryId } from '@entities/transaction';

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
  category: EntryCategoryId | null;
  method: 'voz' | 'teclear' | 'foto';
  open: (mode: 'voice' | 'manual' | 'photo', opts?: OpenOptions) => void;
  close: () => void;
  setStep: (s: ModalStep) => void;
  setEntryType: (t: EntryType | null) => void;
  setAmount: (a: string) => void;
  setNote: (n: string) => void;
  setCategory: (c: EntryCategoryId | null) => void;
  setMethod: (m: 'voz' | 'teclear' | 'foto') => void;
};

export const useRegisterStore = create<RegisterState>((set) => ({
  step: null,
  voiceDefaultTab: 'voz',
  entryType: null,
  amount: '',
  note: '',
  category: null,
  method: 'voz',
  open: (mode, opts) => {
    const entryType = opts?.entryType ?? null;
    const category = entryType ? detectCategory(entryType.id) : null;
    if (mode === 'manual') {
      // With a preset type (e.g. the "Gastar" button), skip the type picker and
      // go straight to the amount step; otherwise start at the picker.
      set({
        step: entryType ? 2 : 1,
        entryType,
        amount: '',
        note: '',
        category,
        method: 'teclear',
      });
    } else if (mode === 'photo') {
      set({ step: 'voice', voiceDefaultTab: 'foto', entryType, amount: '', note: '', category });
    } else {
      set({ step: 'voice', voiceDefaultTab: 'voz', entryType, amount: '', note: '', category });
    }
  },
  close: () => set({ step: null }),
  setStep: (step) => set({ step }),
  // Picking a type seeds a sensible default category the user can still change.
  setEntryType: (entryType) =>
    set({ entryType, category: entryType ? detectCategory(entryType.id) : null }),
  setAmount: (amount) => set({ amount }),
  setNote: (note) => set({ note }),
  setCategory: (category) => set({ category }),
  setMethod: (method) => set({ method }),
}));
