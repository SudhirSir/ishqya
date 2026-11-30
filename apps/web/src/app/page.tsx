'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Flame,
  Heart,
  Lock,
  MessageCircle,
  Mic,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Video,
} from 'lucide-react';
import { webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

export default function WebHomePage() {
  const accessToken = useWebAuthStore((s) => s.accessToken);

  const plansQuery = useQuery({
    queryKey: ['web-home-plans'],
    queryFn: () => webApi.getPlans(),
    enabled: !accessToken,
  });

  const profileQuery = useQuery({
    queryKey: ['web-my-profile', accessToken],
    queryFn: () => webApi.getMyProfile(),
    enabled: Boolean(accessToken),
  });

  const matchesQuery = useQuery({
    queryKey: ['web-matches', accessToken],
    queryFn: () => webApi.getMatches(),
    enabled: Boolean(accessToken),
  });

  const roomsQuery = useQuery({
    queryKey: ['web-rooms-preview', accessToken],
    queryFn: () => webApi.listRooms('All'),
    enabled: Boolean(accessToken),
  });

  if (!accessToken) {
    const plans = plansQuery.data?.items ?? [];

    return (
      <div className="space-y-16 py-2">
        {/* Production Hero */}
        <section className="relative overflow-hidden rounded-[2rem] border border-[#FF3D71]/30 bg-gradient-to-br from-[#16101E] via-[#26112B] to-[#3A1031] px-6 py-16 md:py-24 shadow-2xl">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-[260px] rounded-full bg-[#FF3D71]/25 blur-[110px]" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 w-[380px] h-[220px] rounded-full bg-[#C026D3]/25 blur-[110px]" />

          {/* Left floating video-chat portrait */}
          <div className="hidden lg:block absolute top-12 left-10">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/portrait-woman.jpg"
                alt="ISHQYA community member"
                className="w-32 h-32 rounded-3xl object-cover border-2 border-[#FF3D71]/60 shadow-2xl -rotate-6"
              />
              <span className="absolute -bottom-3 -right-8 rounded-full bg-white text-[#0D0B12] px-3.5 py-1 text-xs font-bold shadow-lg -rotate-3">
                Kya haal?
              </span>
              <span className="absolute -bottom-11 -right-12 rounded-full bg-[#8B5CF6] text-white px-3.5 py-1 text-[11px] font-semibold shadow-lg rotate-2">
                Badhiya, tum batao?
              </span>
            </div>
          </div>

          {/* Right floating video-chat portrait */}
          <div className="hidden lg:block absolute top-14 right-10">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/portrait-man.jpg"
                alt="ISHQYA community member"
                className="w-32 h-32 rounded-3xl object-cover border-2 border-[#C026D3]/60 shadow-2xl rotate-6"
              />
              <span className="absolute -bottom-3 -left-10 rounded-full bg-[#38BDF8] text-[#0D0B12] px-3.5 py-1 text-xs font-bold shadow-lg rotate-3">
                Hey there!
              </span>
              <span className="absolute -bottom-11 -left-14 rounded-full bg-[#FBBF24] text-[#0D0B12] px-3.5 py-1 text-[11px] font-bold shadow-lg -rotate-2">
                Video chat ready?
              </span>
            </div>
          </div>

          {/* Centered Headline & CTAs */}
          <div className="relative z-10 mx-auto max-w-2xl text-center space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 backdrop-blur-md px-4 py-1.5 text-[11px] font-semibold tracking-wider text-[#FF7EB3]">
              <Sparkles className="w-3.5 h-3.5" />
              RANDOM VIDEO CHAT · 18+ SOCIAL DISCOVERY
            </span>

            <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-[1.05]">
              <span className="block text-white">Meet live.</span>
              <span className="block bg-gradient-to-r from-[#FF3D71] via-[#FF7EB3] to-[#C026D3] bg-clip-text text-transparent">
                Feel the spark.
              </span>
            </h1>

            <p className="mx-auto max-w-xl text-sm sm:text-base text-[#E2D8E6] leading-relaxed">
              ISHQYA connects verified adults 18+ through mutual-accept Random
              Video Chat, shared-interest discovery, live audio rooms, and
              private messaging synced across mobile and web.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Link
                href="/auth"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-8 py-3.5 text-sm font-bold text-white shadow-xl hover:opacity-95 transition"
              >
                <span>Open Web App</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <a
                href={process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL ?? '/downloads/ishqya.apk'}
                download="ISHQYA.apk"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-7 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition"
              >
                <Download className="w-4 h-4 text-[#FF7EB3]" />
                <span>Download Android APK</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs text-[#E9E4EA]">
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-4 py-2">
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M3.6 1.8C3.2 2.2 3 2.8 3 3.6v16.8c0 .8.2 1.4.6 1.8l.1.1 9.4-9.4v-.2L3.7 1.7l-.1.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M16.2 16l-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.7 2.1-.1-.1z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M16.3 15.9L13.1 12.7 3.6 22.2c.4.4 1 .4 1.7 0l11-6.3z"
                  />
                  <path
                    fill="#EA4335"
                    d="M16.3 8.1L5.3 1.8c-.7-.4-1.3-.4-1.7 0l9.5 9.5 3.2-3.2z"
                  />
                </svg>
                <span className="font-medium">Google Play</span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/40 px-4 py-2">
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0 fill-current text-white"
                  aria-hidden="true"
                >
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.64-.78 1.08-1.86.96-2.94-.93.04-2.05.62-2.71 1.4-.58.68-1.1 1.78-.96 2.84 1.03.08 2.07-.52 2.71-1.3z" />
                </svg>
                <span className="font-medium">Apple App Store</span>
              </span>
            </div>
          </div>
        </section>

        {/* Core Product Pillars */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#FF7EB3]">
                The Experience
              </span>
              <h2 className="text-2xl font-bold mt-1">
                Built for real chemistry, not endless swiping
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                href: '/video-chat',
                icon: Video,
                title: 'Random Video Chat',
                desc: 'Match by language and vibe. Both people accept before video connects.',
              },
              {
                href: '/discover',
                icon: Flame,
                title: 'Intentional Discovery',
                desc: 'Real verified adult profiles ranked by shared interests and languages.',
              },
              {
                href: '/rooms',
                icon: Mic,
                title: 'Live Audio Rooms',
                desc: 'Host or join rooms across Music, Movies, Gaming, Career, and Lifestyle.',
              },
              {
                href: '/chats',
                icon: MessageCircle,
                title: 'Cross-Device Messaging',
                desc: 'Start chatting on your phone and continue seamlessly on your laptop.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="rounded-2xl border border-white/10 bg-[#191520] p-6 space-y-3 hover:border-[#FF3D71]/50 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FF3D71]/15 border border-[#FF3D71]/40 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#FF7EB3]" />
                  </div>
                  <h3 className="font-semibold text-base">{card.title}</h3>
                  <p className="text-xs text-[#B8AEBB] leading-relaxed">
                    {card.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Safety & Privacy Architecture */}
        <section className="rounded-3xl border border-white/10 bg-[#191520] p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#22C55E]">
              <ShieldCheck className="w-4 h-4" /> Safety &amp; Privacy First
            </span>
            <h2 className="text-2xl md:text-3xl font-bold">
              Your comfort and privacy are never behind a paywall.
            </h2>
            <p className="text-sm text-[#B8AEBB] leading-relaxed">
              Every ISHQYA account requires 18+ age assurance. Sensitive profile
              attributes remain private by default, private conversations are
              never silently recorded, and blocking or reporting takes one tap.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              {[
                { icon: Lock, text: 'Private-by-default age & distance' },
                { icon: ShieldCheck, text: '18+ adult-only verification' },
                { icon: CheckCircle2, text: 'Mutual consent before video' },
                { icon: Smartphone, text: 'Synced Android, iOS & Web' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.text}
                    className="flex items-center gap-2.5 rounded-xl bg-[#241C29] px-3.5 py-2.5 text-[#E2D8E6]"
                  >
                    <Icon className="w-4 h-4 text-[#FF7EB3] shrink-0" />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/video-chat-hero.jpg"
                alt="ISHQYA 1-on-1 Random Video Chat"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          </div>
        </section>

        {/* Transparent Membership (Loaded Live from API) */}
        {plans.length > 0 && (
          <section className="space-y-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#FF7EB3]">
                ISHQYA Plus
              </span>
              <h2 className="text-2xl font-bold mt-1">
                Transparent, straightforward membership
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {plans.map((plan) => (
                <div
                  key={plan.code}
                  className="rounded-3xl border border-white/10 bg-[#191520] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    <span className="text-2xl font-extrabold text-[#FF7EB3]">
                      ₹{(plan.priceMinor / 100).toFixed(0)}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-[#B8AEBB]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/auth"
                    className="inline-block rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-6 py-2.5 text-xs font-semibold"
                  >
                    Get Started
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const firstName = profileQuery.data?.displayName?.split(' ')[0] || 'there';
  const matches = matchesQuery.data?.items ?? [];
  const rooms = roomsQuery.data?.items ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#B8AEBB]">Welcome back to ISHQYA</p>
          <h1 className="text-3xl font-bold">Hey, {firstName}</h1>
        </div>
        <div className="flex gap-3">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2.5 text-sm font-semibold"
          >
            <Flame className="w-4 h-4" />
            Discover People
          </Link>
          <Link
            href="/video-chat"
            className="inline-flex items-center gap-2 rounded-full border border-[#FF3D71]/40 bg-[#FF3D71]/15 px-5 py-2.5 text-sm font-semibold text-[#FF7EB3]"
          >
            <Video className="w-4 h-4" />
            Random Video Chat
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-white/10 bg-[#191520] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#FF3D71]" /> Recent Matches
            </h2>
            <Link href="/chats" className="text-xs text-[#FF7EB3]">
              View all
            </Link>
          </div>
          {matches.length > 0 ? (
            <div className="space-y-2">
              {matches.slice(0, 4).map((m) => (
                <Link
                  key={m.matchId}
                  href={`/chats?matchId=${m.matchId}`}
                  className="flex items-center justify-between rounded-xl bg-[#241C29] p-3 hover:bg-white/10"
                >
                  <span className="text-sm font-medium">{m.partner.displayName}</span>
                  <MessageCircle className="w-4 h-4 text-[#FF7EB3]" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#B8AEBB]">
              No matches yet. Explore Discover or start a Random Video Chat!
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#191520] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#C026D3]" /> Live Audio Rooms
            </h2>
            <Link href="/rooms" className="text-xs text-[#FF7EB3]">
              Explore
            </Link>
          </div>
          {rooms.length > 0 ? (
            <div className="space-y-2">
              {rooms.slice(0, 4).map((r) => (
                <Link
                  key={r.id}
                  href={`/rooms/${r.id}`}
                  className="block rounded-xl bg-[#241C29] p-3 hover:bg-white/10"
                >
                  <p className="text-sm font-medium">{r.title}</p>
                  <p className="text-xs text-[#B8AEBB]">
                    {r.category} · {r.participantCount} listening
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#B8AEBB]">
              No active audio rooms right now. Host one in Live Rooms!
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#FF3D71]/30 bg-gradient-to-br from-[#191520] to-[#241C29] p-6 space-y-3">
          <h2 className="font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FF7EB3]" /> Cross-Device Sync
          </h2>
          <p className="text-xs text-[#B8AEBB] leading-relaxed">
            Your matches, private messages, and preferences stay synced in real
            time between the ISHQYA mobile app and this web app.
          </p>
          <Link
            href="/profile"
            className="inline-block rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-white/10"
          >
            Manage Profile &amp; Privacy
          </Link>
        </div>
      </div>
    </div>
  );
}
