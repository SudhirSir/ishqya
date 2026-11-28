'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WebAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  onboardingComplete: boolean;
  setSession: (data: {
    accessToken: string;
    refreshToken: string;
    userId: string;
    onboardingComplete?: boolean;
  }) => void;
  setOnboardingComplete: (done: boolean) => void;
  clearSession: () => void;
}

export const useWebAuthStore = create<WebAuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      userId: null,
      onboardingComplete: false,
      setSession: ({ accessToken, refreshToken, userId, onboardingComplete }) =>
        set((state) => ({
          accessToken,
          refreshToken,
          userId,
          onboardingComplete:
            onboardingComplete ?? state.onboardingComplete,
        })),
      setOnboardingComplete: (onboardingComplete) => set({ onboardingComplete }),
      clearSession: () =>
        set({
          accessToken: null,
          refreshToken: null,
          userId: null,
          onboardingComplete: false,
        }),
    }),
    {
      name: 'ishqya-web-auth',
    }
  )
);
