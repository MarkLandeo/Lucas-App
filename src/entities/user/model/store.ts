import { create } from 'zustand';
import type { User, OnboardingData } from './types';

const DEFAULT_USER: User = {
  name: 'María Fernández',
  business: 'Puesto Fernández',
  category: 'Ropa y accesorios',
  capital: '150',
};

type UserState = {
  user: User;
  onboarding: OnboardingData;
  setUser: (u: Partial<User>) => void;
  setOnboarding: (d: Partial<OnboardingData>) => void;
  commitOnboarding: () => void;
};

export const useUserStore = create<UserState>((set, get) => ({
  user: DEFAULT_USER,
  onboarding: { name: '', business: '', category: '', capital: '150' },
  setUser: (u) => set((s) => ({ user: { ...s.user, ...u } })),
  setOnboarding: (d) => set((s) => ({ onboarding: { ...s.onboarding, ...d } })),
  commitOnboarding: () => {
    const { onboarding } = get();
    set({
      user: {
        name: onboarding.name || DEFAULT_USER.name,
        business: onboarding.business || DEFAULT_USER.business,
        category: onboarding.category || DEFAULT_USER.category,
        capital: onboarding.capital || '150',
      },
    });
  },
}));
