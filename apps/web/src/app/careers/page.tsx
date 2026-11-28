import React from 'react';
import Link from 'next/link';
import { Briefcase, MapPin } from 'lucide-react';

const OPEN_ROLES = [
  {
    title: 'Senior React Native Engineer',
    team: 'Mobile Engineering',
    location: 'Bengaluru / Remote (India)',
    summary:
      'Own our Expo React Native app, smooth Reanimated gestures, and native LiveKit WebRTC calling.',
  },
  {
    title: 'Staff Backend Engineer (NestJS & WebRTC)',
    team: 'Platform & Real-Time',
    location: 'Bengaluru / Remote (India)',
    summary:
      'Scale our NestJS modular monolith, PostgreSQL + Prisma schemas, Redis matchmaking, and LiveKit rooms.',
  },
  {
    title: 'Trust & Safety Operations Lead',
    team: 'Trust & Safety',
    location: 'Mumbai / Hybrid',
    summary:
      'Lead moderation policy, 18+ safety workflows, verification standards, and community guidelines.',
  },
  {
    title: 'Senior Product Designer (Dark-First UI)',
    team: 'Design',
    location: 'Remote (India)',
    summary:
      'Craft romantic, modern, accessible experiences across mobile, web, and live video chat.',
  },
];

export default function CareersPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 py-6">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#FF3D71]/40 bg-[#FF3D71]/15 px-3.5 py-1 text-xs font-semibold text-[#FF7EB3]">
          <Briefcase className="w-3.5 h-3.5" /> CAREERS AT ISHQYA
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold">
          Build the future of safe social discovery.
        </h1>
        <p className="text-sm text-[#B8AEBB] max-w-2xl">
          We are a product-obsessed team building high-trust dating, live audio
          communities, and random video chat.
        </p>
      </div>

      <div className="space-y-4">
        {OPEN_ROLES.map((role) => (
          <div
            key={role.title}
            className="rounded-2xl border border-white/10 bg-[#191520] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#FF7EB3]">
                {role.team}
              </span>
              <h2 className="text-lg font-bold">{role.title}</h2>
              <p className="text-xs text-[#B8AEBB] max-w-xl">{role.summary}</p>
              <p className="text-xs text-[#7E7385] inline-flex items-center gap-1 pt-1">
                <MapPin className="w-3.5 h-3.5" /> {role.location}
              </p>
            </div>
            <Link
              href="/contact"
              className="shrink-0 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-5 py-2.5 text-xs font-semibold text-center"
            >
              Apply Now
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
