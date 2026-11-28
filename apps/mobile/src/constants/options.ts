import { DatingIntent, GenderIdentity } from '@/types/profile';

export const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+971', label: 'AE +971' },
  { code: '+65', label: 'SG +65' },
] as const;

export const GENDER_OPTIONS: { value: GenderIdentity; label: string }[] = [
  { value: 'woman', label: 'Woman' },
  { value: 'man', label: 'Man' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'trans_woman', label: 'Trans Woman' },
  { value: 'trans_man', label: 'Trans Man' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export const DATING_INTENT_OPTIONS: {
  value: DatingIntent;
  label: string;
  subtitle: string;
}[] = [
  {
    value: 'long_term',
    label: 'Long-term partner',
    subtitle: 'Looking for something real and lasting',
  },
  {
    value: 'meaningful_dating',
    label: 'Meaningful dating',
    subtitle: 'Open to chemistry and seeing where it goes',
  },
  {
    value: 'voice_and_vibe',
    label: 'Voice & vibe first',
    subtitle: 'Connect through conversations before meeting',
  },
  {
    value: 'casual_connections',
    label: 'Casual & spontaneous',
    subtitle: 'Keep things light, honest, and respectful',
  },
  {
    value: 'new_friends',
    label: 'New friends & community',
    subtitle: 'Meet interesting people and join live rooms',
  },
];

export const LANGUAGE_OPTIONS = [
  'English',
  'Hindi',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Punjabi',
  'Urdu',
  'Odia',
] as const;

export const INTEREST_OPTIONS = [
  'Indie Music',
  'Bollywood & Cinema',
  'Specialty Coffee',
  'Late Night Drives',
  'Gaming',
  'Stand-up Comedy',
  'Travel & Roadtrips',
  'Fitness & Yoga',
  'Books & Poetry',
  'Photography',
  'Street Food',
  'Podcasts',
  'Cricket',
  'Art & Design',
  'Cooking',
  'Tech & Startups',
] as const;

export const LIVE_ROOM_CATEGORIES = [
  'All',
  'Music',
  'Entertainment',
  'Movies',
  'Gaming',
  'Relationships',
  'Casual',
  'Career',
  'Lifestyle',
] as const;

export function calculateAgeFromBirthYear(birthYearStr: string): number | null {
  const year = Number(birthYearStr.trim());
  if (!Number.isInteger(year) || year < 1920) return null;
  const currentYear = new Date().getFullYear();
  if (year > currentYear) return null;
  return currentYear - year;
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(username);
}
