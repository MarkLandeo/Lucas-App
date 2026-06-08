import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { syncProfile, clearSignedOut } from '@shared/api';
import type { User, OnboardingData } from './types';

// Empty by design. This is only the pre-onboarding placeholder; it must NEVER
// contain realistic data, because the device session used to push whatever was
// here to the backend at registration time. A filled-in default (the old "María
// Fernández / S/150" sample) became a ghost profile that resurfaced on every
// reinstall. Real values arrive from onboarding (commitOnboarding) or a restore.
const EMPTY_USER: User = {
  name: '',
  business: '',
  category: '',
  capital: '',
  city: '',
};

const EMPTY_ONBOARDING: OnboardingData = {
  name: '',
  business: '',
  category: '',
  capital: '',
  city: '',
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
  resetAll: () => void;
};

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: EMPTY_USER,
      onboarding: { ...EMPTY_ONBOARDING },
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
            name: onboarding.name.trim(),
            business: onboarding.business.trim(),
            category: onboarding.category.trim(),
            // Keep "0" as a real capital: only an empty field falls back to "0".
            capital: onboarding.capital.trim() === '' ? '0' : onboarding.capital.trim(),
            city: onboarding.city.trim(),
          },
          onboardingDone: true,
        });
        // Starting a brand-new business re-enables automatic backend recovery in
        // case the user had previously logged out on this device.
        void clearSignedOut();
        // First time a real profile exists → the device session now registers the
        // backend account WITH this data (registration is gated on onboardingDone),
        // then pushes any later edits.
        syncProfile(get().user);
      },
      // Restore the profile pulled from the backend on a fresh install and mark
      // onboarding done so the user lands straight in the app. Does NOT sync —
      // the profile already exists on the server.
      hydrateFromServer: (u) => set({ user: u, onboardingDone: true }),
      resetSession: () => set({ onboardingDone: false }),
      // Full local reset used by logout: wipe the profile and onboarding flag so
      // the app falls back to Splash/onboarding with a clean slate.
      resetAll: () => set({ user: { ...EMPTY_USER }, onboarding: { ...EMPTY_ONBOARDING }, onboardingDone: false }),
    }),
    {
      name: 'lucas-user',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ user: s.user, onboardingDone: s.onboardingDone }),
    },
  ),
);
