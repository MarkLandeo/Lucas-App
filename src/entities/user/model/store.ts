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
  hydrateFromServer: (u: User) => void;
  resetSession: () => void;
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: DEFAULT_USER,
      onboarding: { name: '', business: '', category: '', capital: '', city: '' },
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
            // Keep "0" as a real capital: only an empty field falls back. Using
            // `||` here treated 0 like "missing" and silently showed 150.
            capital: onboarding.capital.trim() === '' ? '0' : onboarding.capital.trim(),
            city: onboarding.city || DEFAULT_USER.city,
          },
          onboardingDone: true,
        });
        // First time real profile exists → ensures the device session/registration
        // uses this data, then pushes any later edits.
        syncProfile(get().user);
      },
      // Restore the profile pulled from the backend on a fresh install and mark
      // onboarding done so the user lands straight in the app. Does NOT sync —
      // the profile already exists on the server.
      hydrateFromServer: (u) => set({ user: u, onboardingDone: true }),
      resetSession: () => set({ onboardingDone: false }),
    }),
    {
      name: 'lucas-user',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ user: s.user, onboardingDone: s.onboardingDone }),
    },
  ),
);
