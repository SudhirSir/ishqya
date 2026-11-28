import { create } from 'zustand';
import { AuthMode, AuthStatus } from '@/types/profile';

interface AuthState {
  status: AuthStatus;
  mode: AuthMode;
  countryCode: string;
  phoneNumber: string;
  isAgeConfirmed: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  setMode: (mode: AuthMode) => void;
  setPhone: (countryCode: string, phoneNumber: string) => void;
  setAgeConfirmed: (confirmed: boolean) => void;
  setSession: (tokens: {
    accessToken: string;
    refreshToken: string;
    userId: string;
  }) => void;
  beginOnboarding: () => void;
  completeAuth: () => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'unauthenticated',
  mode: 'signup',
  countryCode: '+91',
  phoneNumber: '',
  isAgeConfirmed: false,
  accessToken: null,
  refreshToken: null,
  userId: null,
  setMode: (mode) => set({ mode }),
  setPhone: (countryCode, phoneNumber) => set({ countryCode, phoneNumber }),
  setAgeConfirmed: (isAgeConfirmed) => set({ isAgeConfirmed }),
  setSession: ({ accessToken, refreshToken, userId }) =>
    set({ accessToken, refreshToken, userId }),
  beginOnboarding: () => set({ status: 'onboarding' }),
  completeAuth: () => set({ status: 'authenticated' }),
  signOut: () =>
    set({
      status: 'unauthenticated',
      phoneNumber: '',
      isAgeConfirmed: false,
      accessToken: null,
      refreshToken: null,
      userId: null,
    }),
}));
