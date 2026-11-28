'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Heart, Sparkles, X } from 'lucide-react';
import { webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

const FILTERS = [
  { key: 'all', label: 'For You' },
  { key: 'shared_interests', label: 'Shared Interests' },
  { key: 'languages', label: 'Languages' },
  { key: 'available_now', label: 'Available Now' },
] as const;

export default function WebDiscoverPage() {
  const queryClient = useQueryClient();
  const accessToken = useWebAuthStore((s) => s.accessToken);
  const [filter, setFilter] = useState<string>('all');
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [matchedName, setMatchedName] = useState<string | null>(null);

  const feedQuery = useQuery({
    queryKey: ['web-discover', filter, accessToken],
    queryFn: () => webApi.getDiscoveryFeed(filter),
    enabled: Boolean(accessToken),
  });

  const likeMutation = useMutation({
    mutationFn: ({ id, name, superLike }: { id: string; name: string; superLike: boolean }) =>
      webApi.likeUser(id, superLike).then((res) => ({ res, id, name })),
    onSuccess: ({ res, id, name }) => {
      setDismissedIds((prev) => [...prev, id]);
      if (res.matched) {
        setMatchedName(name);
        queryClient.invalidateQueries({ queryKey: ['web-matches'] });
      }
    },
  });

  const passMutation = useMutation({
    mutationFn: (id: string) => webApi.passUser(id),
    onSuccess: (_res, id) => setDismissedIds((prev) => [...prev, id]),
  });

  const candidates = useMemo(
    () => (feedQuery.data?.items ?? []).filter((c) => !dismissedIds.includes(c.id)),
    [dismissedIds, feedQuery.data?.items]
  );
  const current = candidates[0];

  if (!accessToken) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-[#191520] p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Sign in to discover people</h1>
        <Link
          href="/auth"
          className="inline-block rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-6 py-2.5 text-sm font-semibold"
        >
          Sign In / Join
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Discover</h1>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                filter === f.key
                  ? 'bg-[#FF3D71]/20 border-[#FF3D71] text-white'
                  : 'bg-[#191520] border-white/10 text-[#B8AEBB]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {current ? (
        <div className="rounded-3xl border border-white/15 bg-[#191520] overflow-hidden shadow-2xl">
          <div className="h-80 bg-gradient-to-br from-[#FF3D71]/25 to-[#C026D3]/20 relative flex items-center justify-center">
            {current.photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={current.photos[0]}
                alt={current.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-[#191520] border-2 border-[#FF3D71]/40 flex items-center justify-center text-3xl font-bold text-[#FF7EB3]">
                {current.displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D0B12] via-[#0D0B12]/70 to-transparent p-6">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold">
                  {current.showAge && current.age
                    ? `${current.displayName}, ${current.age}`
                    : current.displayName}
                </h2>
                {current.isVerified && (
                  <CheckCircle2 className="w-5 h-5 text-[#FF7EB3]" />
                )}
              </div>
              {current.city && (
                <p className="text-xs text-[#B8AEBB]">{current.city}</p>
              )}
            </div>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-sm text-[#B8AEBB]">{current.bio}</p>
            <p className="text-xs text-[#B8AEBB]">
              Languages: {current.languages.join(' · ')}
            </p>
            <div className="flex flex-wrap gap-2">
              {current.interests.map((interest) => (
                <span
                  key={interest}
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    current.commonInterests.includes(interest)
                      ? 'bg-[#FF3D71]/20 border-[#FF3D71]/50 text-[#FF7EB3]'
                      : 'bg-[#241C29] border-white/10 text-[#B8AEBB]'
                  }`}
                >
                  {interest}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-center gap-5 pt-2">
              <button
                aria-label="Pass"
                onClick={() => passMutation.mutate(current.id)}
                className="w-14 h-14 rounded-full bg-[#241C29] border border-white/15 flex items-center justify-center hover:bg-white/10"
              >
                <X className="w-6 h-6 text-[#B8AEBB]" />
              </button>
              <button
                aria-label="Super Like"
                onClick={() =>
                  likeMutation.mutate({
                    id: current.id,
                    name: current.displayName,
                    superLike: true,
                  })
                }
                className="w-12 h-12 rounded-full bg-[#241C29] border border-[#C026D3]/50 flex items-center justify-center hover:bg-[#C026D3]/20"
              >
                <Sparkles className="w-5 h-5 text-[#C026D3]" />
              </button>
              <button
                aria-label="Like"
                onClick={() =>
                  likeMutation.mutate({
                    id: current.id,
                    name: current.displayName,
                    superLike: false,
                  })
                }
                className="w-14 h-14 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] flex items-center justify-center shadow-lg hover:opacity-95"
              >
                <Heart className="w-6 h-6 text-white" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-white/10 bg-[#191520] p-10 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-[#FF7EB3] mx-auto" />
          <h2 className="text-lg font-semibold">No new profiles right now</h2>
          <p className="text-xs text-[#B8AEBB]">
            ISHQYA never shows fake profiles. Verified members matching your
            preferences appear here automatically.
          </p>
        </div>
      )}

      {matchedName && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border border-[#FF3D71]/40 bg-[#191520] p-8 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#FF3D71] flex items-center justify-center">
              <Heart className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-2xl font-bold">It&apos;s a Match!</h2>
            <p className="text-sm text-[#B8AEBB]">
              You and {matchedName} both expressed interest.
            </p>
            <div className="flex flex-col gap-2">
              <Link
                href="/chats"
                className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-2.5 text-sm font-semibold"
              >
                Send a Message
              </Link>
              <button
                onClick={() => setMatchedName(null)}
                className="py-2 text-xs text-[#B8AEBB]"
              >
                Keep Discovering
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
