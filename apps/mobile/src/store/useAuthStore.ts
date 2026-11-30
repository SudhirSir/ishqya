import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AuthMode, AuthStatus } from '@/types/profile';

const storage =
  Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage
    ? window.localStorage
    : AsyncStorage;

interface AuthState {
  status: AuthStatus;
  mode: AuthMode;
  countryCode: string;
  phoneNumber: string;
  isAgeConfirmed: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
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

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      status: 'unauthenticated',
      mode: 'signup',
      countryCode: '+91',
      phoneNumber: '',
      isAgeConfirmed: false,
      accessToken: null,
      refreshToken: null,
      userId: null,
      hasHydrated: Platform.OS === 'web',
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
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
    }),
    {
      name: 'ishqya_mobile_auth',
      storage: createJSONStorage(() => storage),
      partialize: (state) => ({
        status: state.status,
        isAgeConfirmed: state.isAgeConfirmed,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        userId: state.userId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
