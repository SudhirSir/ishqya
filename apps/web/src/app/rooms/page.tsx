'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mic, Plus } from 'lucide-react';
import { webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

const CATEGORIES = [
  'All',
  'Music',
  'Entertainment',
  'Movies',
  'Gaming',
  'Relationships',
  'Casual',
  'Career',
  'Lifestyle',
];

export default function WebRoomsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accessToken = useWebAuthStore((s) => s.accessToken);

  const [category, setCategory] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [roomCategory, setRoomCategory] = useState('Music');

  const roomsQuery = useQuery({
    queryKey: ['web-rooms', category, accessToken],
    queryFn: () => webApi.listRooms(category),
    enabled: Boolean(accessToken),
  });

  const createMutation = useMutation({
    mutationFn: () => webApi.createRoom({ title, category: roomCategory }),
    onSuccess: (res) => {
      setShowCreate(false);
      setTitle('');
      queryClient.invalidateQueries({ queryKey: ['web-rooms'] });
      router.push(`/rooms/${res.room.id}`);
    },
  });

  if (!accessToken) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-[#191520] p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Sign in to join Live Audio Rooms</h1>
        <Link
          href="/auth"
          className="inline-block rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-6 py-2.5 text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const rooms = roomsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Live Audio Rooms</h1>
          <p className="text-xs text-[#B8AEBB]">
            Public & interest-based audio communities
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2.5 text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Create Room
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
              category === c
                ? 'bg-[#FF3D71]/20 border-[#FF3D71] text-white'
                : 'bg-[#191520] border-white/10 text-[#B8AEBB]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {rooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((r) => (
            <Link
              key={r.id}
              href={`/rooms/${r.id}`}
              className="rounded-2xl border border-white/10 bg-[#191520] p-5 space-y-2 hover:border-[#FF3D71]/50 transition"
            >
              <div className="flex justify-between text-xs">
                <span className="text-[#FF7EB3] font-semibold">{r.category}</span>
                <span className="text-[#22C55E]">{r.participantCount} listening</span>
              </div>
              <h2 className="font-semibold text-base">{r.title}</h2>
              <p className="text-xs text-[#B8AEBB]">
                Hosted by {r.hostName} · {r.language}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-white/10 bg-[#191520] p-10 text-center space-y-2">
          <Mic className="w-8 h-8 text-[#FF7EB3] mx-auto" />
          <p className="font-semibold">No active rooms in {category}</p>
          <p className="text-xs text-[#B8AEBB]">
            Create a room above to start a conversation.
          </p>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#191520] p-6 space-y-4">
            <h2 className="text-lg font-bold">Host Audio Room</h2>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Room Title"
              className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3.5 py-2.5 text-sm"
            />
            <select
              value={roomCategory}
              onChange={(e) => setRoomCategory(e.target.value)}
              className="w-full rounded-xl bg-[#241C29] border border-white/10 px-3.5 py-2.5 text-sm"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-full bg-white/10 px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={title.trim().length < 3 || createMutation.isPending}
                onClick={() => createMutation.mutate()}
                className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2 text-xs font-semibold disabled:opacity-45"
              >
                Go Live
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
