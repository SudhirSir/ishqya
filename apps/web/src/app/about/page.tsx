import React from 'react';
import Link from 'next/link';
import {
  Globe2,
  HeartHandshake,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import { IshqyaLogo } from '@/components/IshqyaLogo';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-12 py-4">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-[2rem] border border-[#FF3D71]/30 bg-gradient-to-br from-[#16101E] via-[#26112B] to-[#3A1031] p-8 md:p-12 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 shadow-2xl">
        <div className="pointer-events-none absolute -top-20 left-1/3 w-96 h-48 rounded-full bg-[#FF3D71]/20 blur-[100px]" />

        <div className="lg:col-span-7 space-y-5 relative z-10">
          <IshqyaLogo size={48} showWordmark showTagline />
          <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
            Connections that feel{' '}
            <span className="bg-gradient-to-r from-[#FF3D71] via-[#FF7EB3] to-[#C026D3] bg-clip-text text-transparent">
              real, safe, and effortless.
            </span>
          </h1>
          <p className="text-sm md:text-base text-[#E2D8E6] leading-relaxed">
            Built in India for adults 18+ worldwide, ISHQYA goes beyond endless
            swiping—combining spontaneous 1-on-1 Random Video Chat, live audio
            communities, and intentional dating in one dark-first, privacy-led
            platform.
          </p>
        </div>

        <div className="lg:col-span-5 relative z-10">
          <div className="rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/video-chat-hero.jpg"
              alt="ISHQYA Random Video Chat experience"
              className="w-full aspect-[4/3] object-cover"
            />
          </div>
        </div>
      </section>

      {/* Why ISHQYA */}
      <section className="rounded-3xl border border-white/10 bg-[#191520] p-8 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 space-y-2">
          <span className="text-xs font-semibold tracking-widest text-[#FF7EB3] uppercase">
            Our Story
          </span>
          <h2 className="text-2xl font-bold">
            Why we&apos;re building a better third space.
          </h2>
        </div>
        <div className="md:col-span-8 space-y-3 text-sm text-[#B8AEBB] leading-relaxed">
          <p>
            Most dating apps reduce people to static photos and awkward opening
            lines, while random video platforms often lack safety, consent, and
            moderation.
          </p>
          <p>
            <strong className="text-white">ISHQYA</strong> bridges that gap: you
            can break the ice face-to-face on a mutual-accept Random Video Chat,
            hang out in curated Live Audio Rooms around music or cinema, and
            continue the conversation seamlessly across your phone and laptop.
          </p>
        </div>
      </section>

      {/* 4 Core Pillars */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">What Defines ISHQYA</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: '18+ Safety First',
              body: 'Strict adult age assurance, profile verification, and human-reviewed moderation.',
            },
            {
              icon: Video,
              title: 'Mutual-Consent Video',
              body: 'Both adults must accept before any LiveKit video session opens—zero surprise calls.',
            },
            {
              icon: Lock,
              title: 'Private by Default',
              body: 'Age, gender, and distance stay private unless you choose to share them.',
            },
            {
              icon: Globe2,
              title: '12+ Languages',
              body: 'Connect naturally in Hindi, English, Tamil, Telugu, Kannada, Bengali, and more.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-white/10 bg-[#191520] p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FF3D71]/15 border border-[#FF3D71]/40 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#FF7EB3]" />
                </div>
                <h3 className="font-semibold text-base">{item.title}</h3>
                <p className="text-xs text-[#B8AEBB] leading-relaxed">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01',
              icon: HeartHandshake,
              title: 'Verify & Set Your Vibe',
              desc: 'Quick mobile OTP + 18+ assurance, then pick your languages, interests, and privacy settings.',
            },
            {
              step: '02',
              icon: Mic,
              title: 'Discover or Go Live',
              desc: 'Browse curated profiles, jump into a 1-on-1 Random Video Chat, or join a Live Audio Room.',
            },
            {
              step: '03',
              icon: Sparkles,
              title: 'Connect Across Devices',
              desc: 'When the feeling is mutual, chat in real time with AI icebreakers on both mobile and web.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-[#191520] p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold tracking-widest text-[#FF7EB3]">
                    STEP {item.step}
                  </span>
                  <Icon className="w-4 h-4 text-[#C026D3]" />
                </div>
                <h3 className="font-semibold text-base">{item.title}</h3>
                <p className="text-xs text-[#B8AEBB] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="rounded-3xl border border-white/10 bg-[#191520] p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Ready to meet someone real?</h2>
          <p className="text-xs text-[#B8AEBB] mt-1">
            Your next crush is one connection away.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-6 py-2.5 text-xs font-semibold"
          >
            <Sparkles className="w-4 h-4" /> Open Web App
          </Link>
          <Link
            href="/careers"
            className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold hover:bg-white/10"
          >
            View Careers
          </Link>
          <Link
            href="/contact"
            className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold hover:bg-white/10"
          >
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
