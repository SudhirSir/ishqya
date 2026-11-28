export type AuthMode = 'signup' | 'login';

export type AuthStatus = 'unauthenticated' | 'onboarding' | 'authenticated';

export type GenderIdentity =
  | 'woman'
  | 'man'
  | 'non_binary'
  | 'trans_woman'
  | 'trans_man'
  | 'prefer_not_to_say';

export type DatingIntent =
  | 'long_term'
  | 'meaningful_dating'
  | 'casual_connections'
  | 'new_friends'
  | 'voice_and_vibe';

export interface PrivacySettings {
  showAge: boolean;
  showGender: boolean;
  showApproximateDistance: boolean;
  showOnlineStatus: boolean;
  allowMessageRequests: boolean;
  readReceipts: boolean;
}

export interface ProfileCardData {
  id: string;
  displayName: string;
  username?: string;
  age?: number;
  showAge?: boolean;
  bio: string;
  photos: string[];
  interests: string[];
  commonInterests?: string[];
  languages: string[];
  approximateDistanceKm?: number;
  city?: string;
  isVerified: boolean;
  isAvailableNow?: boolean;
  intent?: string;
}
