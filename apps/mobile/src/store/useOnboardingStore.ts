import { create } from 'zustand';
import { DatingIntent, GenderIdentity, PrivacySettings } from '@/types/profile';

export interface OnboardingState {
  displayName: string;
  birthYear: string;
  username: string;
  bio: string;
  photos: string[];
  genderIdentity: GenderIdentity | null;
  datingPreferences: GenderIdentity[];
  datingIntent: DatingIntent | null;
  languages: string[];
  interests: string[];
  city: string;
  enableApproximateLocation: boolean;
  privacy: PrivacySettings;
  notificationsEnabled: boolean;
  setField: <K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) => void;
  toggleArrayItem: (
    key: 'datingPreferences' | 'languages' | 'interests',
    item: string
  ) => void;
  updatePrivacy: <K extends keyof PrivacySettings>(
    key: K,
    value: PrivacySettings[K]
  ) => void;
  resetOnboarding: () => void;
}

export type OnboardingData = Omit<
  OnboardingState,
  'setField' | 'toggleArrayItem' | 'updatePrivacy' | 'resetOnboarding'
>;

const initialOnboardingData: OnboardingData = {
  displayName: '',
  birthYear: '',
  username: '',
  bio: '',
  photos: [],
  genderIdentity: null,
  datingPreferences: [],
  datingIntent: null,
  languages: ['English', 'Hindi'],
  interests: [],
  city: '',
  enableApproximateLocation: false,
  // Sensitive profile attributes are private by default.
  privacy: {
    showAge: false,
    showGender: false,
    showApproximateDistance: false,
    showOnlineStatus: false,
    allowMessageRequests: true,
    readReceipts: true,
  },
  notificationsEnabled: false,
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  ...initialOnboardingData,
  setField: (key, value) => set({ [key]: value } as Partial<OnboardingState>),
  toggleArrayItem: (key, item) =>
    set((state) => {
      const current = state[key] as string[];
      const exists = current.includes(item);
      const next = exists
        ? current.filter((v) => v !== item)
        : [...current, item];
      return { [key]: next } as Partial<OnboardingState>;
    }),
  updatePrivacy: (key, value) =>
    set((state) => ({
      privacy: {
        ...state.privacy,
        [key]: value,
      },
    })),
  resetOnboarding: () => set(initialOnboardingData),
}));
