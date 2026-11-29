import { create } from 'zustand';
import { AuthMode, AuthStatus } from '@/types/profile';

const STORAGE_KEY = 'ishqya_mobile_auth';

interface PersistedAuth {
  status: AuthStatus;
  isAgeConfirmed: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
}

function loadPersistedAuth(): Partial<PersistedAuth> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedAuth>) : {};
  } catch {
    return {};
  }
}

function savePersistedAuth(data: PersistedAuth) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function clearPersistedAuth() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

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

const initial = loadPersistedAuth();

export const useAuthStore = create<AuthState>((set, get) => ({
  status: initial.status ?? 'unauthenticated',
  mode: 'signup',
  countryCode: '+91',
  phoneNumber: '',
  isAgeConfirmed: initial.isAgeConfirmed ?? false,
  accessToken: initial.accessToken ?? null,
  refreshToken: initial.refreshToken ?? null,
  userId: initial.userId ?? null,
  setMode: (mode) => set({ mode }),
  setPhone: (countryCode, phoneNumber) => set({ countryCode, phoneNumber }),
  setAgeConfirmed: (isAgeConfirmed) => {
    set({ isAgeConfirmed });
    const s = get();
    savePersistedAuth({
      status: s.status,
      isAgeConfirmed,
      accessToken: s.accessToken,
      refreshToken: s.refreshToken,
      userId: s.userId,
    });
  },
  setSession: ({ accessToken, refreshToken, userId }) => {
    set({ accessToken, refreshToken, userId });
    const s = get();
    savePersistedAuth({
      status: s.status,
      isAgeConfirmed: s.isAgeConfirmed,
      accessToken,
      refreshToken,
      userId,
    });
  },
  beginOnboarding: () => {
    set({ status: 'onboarding' });
    const s = get();
    savePersistedAuth({
      status: 'onboarding',
      isAgeConfirmed: s.isAgeConfirmed,
      accessToken: s.accessToken,
      refreshToken: s.refreshToken,
      userId: s.userId,
    });
  },
  completeAuth: () => {
    set({ status: 'authenticated' });
    const s = get();
    savePersistedAuth({
      status: 'authenticated',
      isAgeConfirmed: s.isAgeConfirmed,
      accessToken: s.accessToken,
      refreshToken: s.refreshToken,
      userId: s.userId,
    });
  },
  signOut: () => {
    clearPersistedAuth();
    set({
      status: 'unauthenticated',
      phoneNumber: '',
      isAgeConfirmed: false,
      accessToken: null,
      refreshToken: null,
      userId: null,
    });
  },
}));
