'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

export default function WebProfilePage() {
  const queryClient = useQueryClient();
  const accessToken = useWebAuthStore((s) => s.accessToken);
  const clearSession = useWebAuthStore((s) => s.clearSession);
  const [notice, setNotice] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ['web-profile-full', accessToken],
    queryFn: () => webApi.getMyProfile(),
    enabled: Boolean(accessToken),
  });

  const prefsQuery = useQuery({
    queryKey: ['web-prefs-full', accessToken],
    queryFn: () => webApi.getPreferences(),
    enabled: Boolean(accessToken),
  });

  const plansQuery = useQuery({
    queryKey: ['web-plans'],
    queryFn: () => webApi.getPlans(),
  });

  const togglePrefMutation = useMutation({
    mutationFn: (patch: Record<string, boolean>) => webApi.updatePreferences(patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['web-prefs-full'] });
      setNotice('Privacy preference updated.');
    },
  });

  if (!accessToken) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-[#191520] p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Sign in to view your profile</h1>
        <Link
          href="/auth"
          className="inline-block rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-6 py-2.5 text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const profile = profileQuery.data;
  const prefs = prefsQuery.data;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {notice && (
        <div className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 p-3 text-xs text-[#22C55E]">
          {notice}
        </div>
      )}

      <div className="rounded-3xl border border-white/10 bg-[#191520] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {profile?.displayName ?? 'ISHQYA Member'}
          </h1>
          <p className="text-sm text-[#FF7EB3]">@{profile?.username ?? '—'}</p>
          <p className="text-xs text-[#B8AEBB] mt-2">{profile?.bio}</p>
        </div>

        <div className="flex gap-3">
          <Link
            href="/onboarding"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-white/10"
          >
            Edit Profile
          </Link>
          <button
            onClick={async () => {
              await webApi.submitVerification('selfie_liveness');
              setNotice('Verification request submitted.');
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FF3D71]/20 border border-[#FF3D71]/40 px-4 py-2 text-xs font-semibold text-[#FF7EB3]"
          >
            <ShieldCheck className="w-4 h-4" />
            {profile?.verificationStatus ?? 'Verify'}
          </button>
        </div>
      </div>

      {/* Privacy & Account Controls */}
      {prefs && (
        <div className="rounded-3xl border border-white/10 bg-[#191520] p-6 space-y-4">
          <h2 className="font-semibold">Privacy Controls</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                ['showAge', 'Show my age'],
                ['showGender', 'Show my gender identity'],
                ['showOnlineStatus', 'Show availability status'],
                ['allowMessageRequests', 'Allow message requests'],
                ['readReceipts', 'Read receipts'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-xl bg-[#241C29] p-3.5 text-sm cursor-pointer"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) =>
                    togglePrefMutation.mutate({ [key]: e.target.checked })
                  }
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ISHQYA Plus Plans */}
      <div className="rounded-3xl border border-white/10 bg-[#191520] p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#FF7EB3]" /> ISHQYA Plus
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(plansQuery.data?.items ?? []).map((plan) => (
            <div
              key={plan.code}
              className="rounded-2xl border border-white/10 bg-[#241C29] p-5 space-y-3"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-semibold">{plan.name}</h3>
                <span className="text-lg font-bold text-[#FF7EB3]">
                  ₹{(plan.priceMinor / 100).toFixed(0)}
                </span>
              </div>
              <ul className="text-xs text-[#B8AEBB] space-y-1">
                {plan.features.map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
              <button
                onClick={async () => {
                  await webApi.createCheckout(
                    plan.code,
                    `web_${Date.now()}_${plan.code}`
                  );
                  setNotice(`Checkout initialized for ${plan.name}.`);
                }}
                className="w-full rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-2 text-xs font-semibold"
              >
                Choose Plan
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Explicit Account Deletion */}
      <div className="rounded-3xl border border-red-500/30 bg-red-500/5 p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-red-300">Delete Account</h2>
          <p className="text-xs text-[#B8AEBB]">
            Request permanent deletion of your ISHQYA account and profile data.
          </p>
        </div>
        <button
          onClick={async () => {
            await webApi.deleteAccount();
            clearSession();
            setNotice('Account deletion requested.');
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-4 py-2 text-xs font-semibold text-red-300"
        >
          <Trash2 className="w-3.5 h-3.5" /> Request Deletion
        </button>
      </div>
    </div>
  );
}
