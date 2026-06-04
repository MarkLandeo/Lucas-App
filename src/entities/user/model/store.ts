import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncProfile } from '@shared/api';
import type { User, OnboardingData } from './types';

const DEFAULT_USER: User = {
  name: 'María Fernández',
  business: 'Puesto Fernández',
  category: 'Ropa y accesorios',
  capital: '150',
  city: 'Tarapoto',
};

type UserState = {
  user: User;
  onboarding: OnboardingData;
  onboardingDone: boolean;
  setUser: (u: Partial<User>) => void;
  setOnboarding: (d: Partial<OnboardingData>) => void;
  commitOnboarding: () => void;
  resetSession: () => void;
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: DEFAULT_USER,
      onboarding: { name: '', business: '', category: '', capital: '150', city: '' },
      onboardingDone: false,
      setUser: (u) => {
        set((s) => ({ user: { ...s.user, ...u } }));
        syncProfile(get().user);
      },
      setOnboarding: (d) => set((s) => ({ onboarding: { ...s.onboarding, ...d } })),
      commitOnboarding: () => {
        const { onboarding } = get();
        set({
          user: {
            name: onboarding.name || DEFAULT_USER.name,
            business: onboarding.business || DEFAULT_USER.business,
            category: onboarding.category || DEFAULT_USER.category,
            capital: onboarding.capital || '150',
            city: onboarding.city || DEFAULT_USER.city,
          },
          onboardingDone: true,
        });
        // First time real profile exists → ensures the device session/registration
        // uses this data, then pushes any later edits.
        syncProfile(get().user);
      },
      resetSession: () => set({ onboardingDone: false }),
    }),
    {
      name: 'fincoach-user',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ user: s.user, onboardingDone: s.onboardingDone }),
    },
  ),
);
