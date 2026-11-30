'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

const INTERESTS = [
  'Indie Music',
  'Bollywood & Cinema',
  'Specialty Coffee',
  'Late Night Drives',
  'Gaming',
  'Stand-up Comedy',
  'Travel & Roadtrips',
  'Fitness & Yoga',
  'Books & Poetry',
  'Podcasts',
];

const LANGUAGES = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Bengali', 'Marathi'];

export default function WebOnboardingPage() {
  const router = useRouter();
  const accessToken = useWebAuthStore((s) => s.accessToken);
  const setOnboardingComplete = useWebAuthStore((s) => s.setOnboardingComplete);

  useEffect(() => {
    if (!accessToken) {
      router.replace('/auth');
    }
  }, [accessToken, router]);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [city, setCity] = useState('');
  const [genderIdentity, setGenderIdentity] = useState('WOMAN');
  const [datingIntent, setDatingIntent] = useState('MEANINGFUL_DATING');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['English', 'Hindi']);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [showAge, setShowAge] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleAiBio = async () => {
    try {
      const res = await webApi.suggestBio(displayName, selectedInterests);
      if (res.suggestions[0]) setBio(res.suggestions[0]);
    } catch {
      // Ignore if offline
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await Promise.all([
        webApi.upsertProfile({
          displayName,
          username: username.toLowerCase().replace(/[^a-z0-9_]/g, ''),
          bio,
          city,
          genderIdentity,
          languages: selectedLanguages,
          interests: selectedInterests,
          onboardingComplete: true,
        }),
        webApi.updatePreferences({
          datingIntent,
          preferredLanguages: selectedLanguages,
          showAge,
        }),
      ]);
      setOnboardingComplete(true);
      router.replace('/discover');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-6">
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-white/10 bg-[#191520] p-8 space-y-6"
      >
        <div>
          <h1 className="text-2xl font-bold">Complete your ISHQYA profile</h1>
          <p className="text-sm text-[#B8AEBB]">
            Sensitive attributes remain private by default.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-[#B8AEBB]">Display Name</label>
            <input
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#B8AEBB]">Username</label>
            <input
              required
              minLength={3}
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
              }
              placeholder="your_handle"
              className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs text-[#B8AEBB]">Bio</label>
            <button
              type="button"
              onClick={handleAiBio}
              className="inline-flex items-center gap-1 text-xs text-[#FF7EB3] hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" /> AI Bio Assistant
            </button>
          </div>
          <textarea
            rows={3}
            maxLength={180}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your vibe..."
            className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-[#B8AEBB]">Identity</label>
            <select
              value={genderIdentity}
              onChange={(e) => setGenderIdentity(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3 py-2.5 text-sm"
            >
              <option value="WOMAN">Woman</option>
              <option value="MAN">Man</option>
              <option value="NON_BINARY">Non-binary</option>
              <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#B8AEBB]">Intent</label>
            <select
              value={datingIntent}
              onChange={(e) => setDatingIntent(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3 py-2.5 text-sm"
            >
              <option value="MEANINGFUL_DATING">Meaningful dating</option>
              <option value="LONG_TERM">Long-term partner</option>
              <option value="VOICE_AND_VIBE">Video & vibe first</option>
              <option value="NEW_FRIENDS">New friends</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#B8AEBB]">City (Optional)</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Bengaluru"
              className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-[#B8AEBB]">Languages</label>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((lang) => (
              <button
                type="button"
                key={lang}
                onClick={() => toggleItem(selectedLanguages, setSelectedLanguages, lang)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  selectedLanguages.includes(lang)
                    ? 'bg-[#FF3D71]/25 border-[#FF3D71] text-white'
                    : 'bg-[#241C29] border-white/10 text-[#B8AEBB]'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-[#B8AEBB]">
            Interests ({selectedInterests.length} selected, min 3)
          </label>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => toggleItem(selectedInterests, setSelectedInterests, item)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                  selectedInterests.includes(item)
                    ? 'bg-[#C026D3]/30 border-[#C026D3] text-white'
                    : 'bg-[#241C29] border-white/10 text-[#B8AEBB]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#B8AEBB]">
          <input
            type="checkbox"
            checked={showAge}
            onChange={(e) => setShowAge(e.target.checked)}
          />
          Show my age on my public profile (off by default)
        </label>

        <button
          type="submit"
          disabled={saving || selectedInterests.length < 3}
          className="w-full rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-3 text-sm font-semibold disabled:opacity-45"
        >
          {saving ? 'Saving Profile...' : 'Save & Start Discovering'}
        </button>
      </form>
    </div>
  );
}
