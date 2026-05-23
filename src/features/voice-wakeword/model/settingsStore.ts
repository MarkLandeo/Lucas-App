import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Off by default: always-on listening is opt-in (battery + a persistent
// notification), and the user must consciously enable it from Perfil.
type WakeWordState = {
  enabled: boolean;
  setEnabled: (v: boolean) => void;
};

export const useWakeWordStore = create<WakeWordState>()(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled }),
    }),
    {
      name: 'fincoach-wakeword',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
