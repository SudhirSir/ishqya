'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, ShieldAlert, Sparkles } from 'lucide-react';
import { io } from 'socket.io-client';
import { WEB_WS_BASE, webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

export default function WebChatsPage() {
  const queryClient = useQueryClient();
  const accessToken = useWebAuthStore((s) => s.accessToken);
  const myUserId = useWebAuthStore((s) => s.userId);

  const [tab, setTab] = useState<'matches' | 'requests'>('matches');
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [partnerTyping, setPartnerTyping] = useState(false);

  const matchesQuery = useQuery({
    queryKey: ['web-matches', accessToken],
    queryFn: () => webApi.getMatches(),
    enabled: Boolean(accessToken),
  });

  const requestsQuery = useQuery({
    queryKey: ['web-requests', accessToken],
    queryFn: () => webApi.getMessageRequests(),
    enabled: Boolean(accessToken),
  });

  const matches = matchesQuery.data?.items ?? [];
  const selectedMatch =
    matches.find((m) => m.matchId === activeMatchId) ?? matches[0] ?? null;
  const selectedMatchId = selectedMatch?.matchId ?? null;

  const messagesQuery = useQuery({
    queryKey: ['web-messages', selectedMatchId, accessToken],
    queryFn: () => webApi.getMessages(selectedMatchId!),
    enabled: Boolean(accessToken && selectedMatchId),
  });

  useEffect(() => {
    if (!accessToken || !selectedMatchId) return;
    webApi.markRead(selectedMatchId).catch(() => {});

    const socket = io(`${WEB_WS_BASE}/chat`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      socket.emit('match:join', { matchId: selectedMatchId });
    });

    socket.on('message:new', () => {
      queryClient.invalidateQueries({
        queryKey: ['web-messages', selectedMatchId],
      });
    });

    socket.on(
      'typing:update',
      (evt: { matchId: string; userId: string; isTyping: boolean }) => {
        if (evt.matchId === selectedMatchId && evt.userId !== myUserId) {
          setPartnerTyping(evt.isTyping);
        }
      }
    );

    return () => {
      socket.disconnect();
    };
  }, [accessToken, myUserId, queryClient, selectedMatchId]);

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      webApi.sendMessage(selectedMatchId!, content),
    onSuccess: () => {
      setDraft('');
      queryClient.invalidateQueries({
        queryKey: ['web-messages', selectedMatchId],
      });
    },
  });

  if (!accessToken) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-[#191520] p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Sign in to access your Chats</h1>
        <Link
          href="/auth"
          className="inline-block rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-6 py-2.5 text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const messages = messagesQuery.data?.items ?? [];
  const requests = requestsQuery.data?.items ?? [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-[calc(100vh-11rem)]">
      {/* Left Sidebar: Matches & Requests */}
      <div className="md:col-span-4 rounded-3xl border border-white/10 bg-[#191520] p-4 flex flex-col gap-4 overflow-hidden">
        <div className="grid grid-cols-2 rounded-full bg-[#241C29] p-1">
          <button
            onClick={() => setTab('matches')}
            className={`py-1.5 rounded-full text-xs font-semibold ${
              tab === 'matches' ? 'bg-[#FF3D71] text-white' : 'text-[#B8AEBB]'
            }`}
          >
            Matches ({matches.length})
          </button>
          <button
            onClick={() => setTab('requests')}
            className={`py-1.5 rounded-full text-xs font-semibold ${
              tab === 'requests' ? 'bg-[#FF3D71] text-white' : 'text-[#B8AEBB]'
            }`}
          >
            Requests ({requests.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {tab === 'matches'
            ? matches.map((m) => (
                <button
                  key={m.matchId}
                  onClick={() => setActiveMatchId(m.matchId)}
                  className={`w-full text-left rounded-2xl p-3.5 transition flex items-center justify-between ${
                    selectedMatchId === m.matchId
                      ? 'bg-[#FF3D71]/20 border border-[#FF3D71]/40'
                      : 'bg-[#241C29] hover:bg-white/5'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{m.partner.displayName}</p>
                    <p className="text-xs text-[#B8AEBB]">@{m.partner.username}</p>
                  </div>
                </button>
              ))
            : requests.map((req) => (
                <div key={req.id} className="rounded-2xl bg-[#241C29] p-3.5 space-y-2">
                  <p className="text-sm font-semibold">{req.fromUser.displayName}</p>
                  <p className="text-xs text-[#B8AEBB]">{req.introText}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        await webApi.respondMessageRequest(req.id, 'accept');
                        queryClient.invalidateQueries({ queryKey: ['web-requests'] });
                        queryClient.invalidateQueries({ queryKey: ['web-matches'] });
                        setTab('matches');
                      }}
                      className="flex-1 rounded-full bg-[#FF3D71] py-1 text-xs font-semibold"
                    >
                      Accept
                    </button>
                    <button
                      onClick={async () => {
                        await webApi.respondMessageRequest(req.id, 'decline');
                        queryClient.invalidateQueries({ queryKey: ['web-requests'] });
                      }}
                      className="flex-1 rounded-full bg-white/10 py-1 text-xs"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
        </div>
      </div>

      {/* Right Thread */}
      <div className="md:col-span-8 rounded-3xl border border-white/10 bg-[#191520] flex flex-col overflow-hidden">
        {selectedMatch ? (
          <>
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">{selectedMatch.partner.displayName}</h2>
                {partnerTyping && (
                  <p className="text-xs text-[#FF7EB3]">typing...</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    await webApi.unmatch(selectedMatch.matchId);
                    queryClient.invalidateQueries({ queryKey: ['web-matches'] });
                  }}
                  className="rounded-full bg-white/5 px-3 py-1.5 text-xs text-[#B8AEBB] hover:text-white"
                >
                  Unmatch
                </button>
                <button
                  onClick={async () => {
                    await webApi.blockUser(selectedMatch.partner.userId, 'Blocked from web chat');
                    queryClient.invalidateQueries({ queryKey: ['web-matches'] });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-3 py-1.5 text-xs text-red-300"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> Block
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {messages.map((msg) => {
                const mine = msg.senderId === myUserId;
                return (
                  <div
                    key={msg.id}
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                      mine
                        ? 'ml-auto bg-[#FF3D71] text-white'
                        : 'mr-auto bg-[#241C29] border border-white/10 text-white'
                    }`}
                  >
                    {msg.content}
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                sendMutation.mutate(draft.trim());
              }}
              className="p-4 border-t border-white/10 flex items-center gap-2"
            >
              <button
                type="button"
                title="AI Icebreaker"
                onClick={async () => {
                  const res = await webApi.getIcebreakers(
                    selectedMatch.partner.displayName
                  );
                  if (res.suggestions[0]) setDraft(res.suggestions[0]);
                }}
                className="w-10 h-10 rounded-full bg-[#241C29] border border-[#FF3D71]/40 flex items-center justify-center text-[#FF7EB3]"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 rounded-full bg-[#241C29] border border-white/10 px-4 py-2.5 text-sm focus:outline-none focus:border-[#FF3D71]"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sendMutation.isPending}
                className="w-10 h-10 rounded-full bg-[#FF3D71] flex items-center justify-center disabled:opacity-45"
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-[#B8AEBB]">
            Select a match to continue your conversation across mobile and web.
          </div>
        )}
      </div>
    </div>
  );
}
