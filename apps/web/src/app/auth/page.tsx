'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { IshqyaLogo } from '@/components/IshqyaLogo';
import { webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

export default function WebAuthPage() {
  const router = useRouter();
  const setSession = useWebAuthStore((s) => s.setSession);

  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [isAgeConfirmed, setIsAgeConfirmed] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingGoogleToken, setPendingGoogleToken] = useState<string | null>(null);
  const [pendingGoogleEmail, setPendingGoogleEmail] = useState<string | null>(null);

  const currentYear = new Date().getFullYear();
  const parsedBirthYear = Number(birthYear);
  const isUnderage =
    (mode === 'signup' || Boolean(pendingGoogleToken)) &&
    birthYear.length === 4 &&
    currentYear - parsedBirthYear < 18;

  const completeGoogleAuth = async (
    googleAccessToken: string,
    agePayload?: { birthYear: number; isAgeConfirmed: boolean }
  ) => {
    const res = await webApi.googleAuth({
      accessToken: googleAccessToken,
      ...agePayload,
    });
    if ('requiresAgeConfirmation' in res && res.requiresAgeConfirmation) {
      setPendingGoogleToken(googleAccessToken);
      setPendingGoogleEmail(res.googleProfile.email);
      return;
    }
    if ('accessToken' in res) {
      setSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        userId: res.user.id,
        onboardingComplete: res.user.onboardingComplete,
      });
      if (res.isNewUser || !res.user.onboardingComplete) {
        router.replace('/onboarding');
      } else {
        router.replace('/discover');
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
    if (!clientId || clientId.startsWith('replace-with-')) {
      setError(
        'Google Sign-In is not configured yet. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.'
      );
      return;
    }

    setLoading(true);
    try {
      const w = window as unknown as {
        google?: {
          accounts?: {
            oauth2?: {
              initTokenClient: (config: {
                client_id: string;
                scope: string;
                prompt?: string;
                callback: (resp: { access_token?: string; error?: string }) => void;
                error_callback?: (err: { type?: string; message?: string }) => void;
              }) => { requestAccessToken: () => void };
            };
          };
        };
      };

      if (!w.google?.accounts?.oauth2?.initTokenClient) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.defer = true;
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error('Failed to load Google Sign-In script.'));
          document.head.appendChild(script);
        });
      }

      const oauth2 = w.google?.accounts?.oauth2;
      if (!oauth2) {
        throw new Error('Google Identity Services did not initialize.');
      }

      const token = await new Promise<string>((resolve, reject) => {
        const client = oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          prompt: 'select_account',
          callback: (resp) => {
            if (resp.error) {
              reject(new Error(`Google sign-in failed: ${resp.error}`));
            } else if (resp.access_token) {
              resolve(resp.access_token);
            } else {
              reject(new Error('No access token returned from Google.'));
            }
          },
          error_callback: (err) => {
            reject(
              new Error(err.message || err.type || 'Google sign-in was cancelled.')
            );
          },
        });
        client.requestAccessToken();
      });

      await completeGoogleAuth(
        token,
        mode === 'signup' && isAgeConfirmed && birthYear.length === 4
          ? { birthYear: parsedBirthYear, isAgeConfirmed }
          : undefined
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmGoogleAge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleToken || isUnderage || !isAgeConfirmed || birthYear.length !== 4) {
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await completeGoogleAuth(pendingGoogleToken, {
        birthYear: parsedBirthYear,
        isAgeConfirmed: true,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await webApi.requestOtp({
        countryCode,
        phoneNumber: phoneNumber.replace(/[^0-9]/g, ''),
        mode,
        birthYear: mode === 'signup' ? parsedBirthYear : undefined,
        isAgeConfirmed: mode === 'signup' ? isAgeConfirmed : undefined,
      });
      if (res.devOtp) setDevOtpHint(res.devOtp);
      setStep('otp');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await webApi.verifyOtp({
        countryCode,
        phoneNumber: phoneNumber.replace(/[^0-9]/g, ''),
        code: otp,
        birthYear: mode === 'signup' ? parsedBirthYear : undefined,
        isAgeConfirmed: mode === 'signup' ? isAgeConfirmed : undefined,
      });
      setSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        userId: res.user.id,
        onboardingComplete: res.user.onboardingComplete,
      });
      if (res.isNewUser || !res.user.onboardingComplete) {
        router.replace('/onboarding');
      } else {
        router.replace('/discover');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-10">
      <div className="rounded-3xl border border-white/10 bg-[#191520] p-8 space-y-6">
        <div className="space-y-2 flex flex-col items-center text-center">
          <IshqyaLogo size={54} showWordmark showTagline />
          <h1 className="text-xl font-bold pt-2">
            {mode === 'signup' ? 'Create your account (18+)' : 'Welcome back'}
          </h1>
          <p className="text-xs text-[#B8AEBB]">
            Passwordless mobile OTP verification synced with your mobile account
          </p>
        </div>

        <div className="grid grid-cols-2 rounded-full bg-[#241C29] p-1 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setStep('phone');
            }}
            className={`py-2 rounded-full text-xs font-semibold ${
              mode === 'signup' ? 'bg-[#FF3D71] text-white' : 'text-[#B8AEBB]'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setStep('phone');
            }}
            className={`py-2 rounded-full text-xs font-semibold ${
              mode === 'login' ? 'bg-[#FF3D71] text-white' : 'text-[#B8AEBB]'
            }`}
          >
            Log In
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div className="space-y-1">
                  <label className="text-xs text-[#B8AEBB]">Year of Birth</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 1998"
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5 text-sm text-white"
                  />
                  {isUnderage && (
                    <p className="text-xs text-red-400">
                      You must be 18 or older to use ISHQYA.
                    </p>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-[#B8AEBB] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAgeConfirmed}
                    onChange={(e) => setIsAgeConfirmed(e.target.checked)}
                    required
                  />
                  I confirm that I am 18 years of age or older.
                </label>
              </>
            )}

            <div className="space-y-1">
              <label className="text-xs text-[#B8AEBB]">Mobile Number</label>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#241C29] px-3 py-2.5 text-sm"
                >
                  <option value="+91">+91</option>
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                  <option value="+971">+971</option>
                  <option value="+65">+65</option>
                </select>
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || isUnderage}
              className="w-full rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-3 text-sm font-semibold disabled:opacity-45"
            >
              {loading ? 'Sending OTP...' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-[#B8AEBB]">
                6-Digit OTP for {countryCode} {phoneNumber}
              </label>
              <input
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="000000"
                className="w-full rounded-xl border border-[#FF3D71]/50 bg-[#241C29] px-4 py-3 text-center text-lg tracking-[0.4em] font-bold"
              />
            </div>

            {devOtpHint && (
              <p className="text-xs text-[#FF7EB3] bg-[#FF3D71]/10 rounded-xl p-3">
                Development OTP: <strong>{devOtpHint}</strong>
              </p>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-3 text-sm font-semibold disabled:opacity-45"
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
            </button>
          </form>
        )}

        {pendingGoogleToken ? (
          <form onSubmit={handleConfirmGoogleAge} className="space-y-4 pt-2 border-t border-white/10">
            <p className="text-xs text-[#E9E4EA]">
              Confirm 18+ age to finish creating your account for{' '}
              <strong>{pendingGoogleEmail}</strong>
            </p>
            <div className="space-y-1">
              <label className="text-xs text-[#B8AEBB]">Year of Birth</label>
              <input
                type="number"
                required
                placeholder="e.g. 1998"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#B8AEBB] cursor-pointer">
              <input
                type="checkbox"
                checked={isAgeConfirmed}
                onChange={(e) => setIsAgeConfirmed(e.target.checked)}
                required
              />
              I confirm that I am 18 years of age or older.
            </label>
            <button
              type="submit"
              disabled={loading || isUnderage || !isAgeConfirmed || birthYear.length !== 4}
              className="w-full rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-3 text-sm font-semibold disabled:opacity-45"
            >
              {loading ? 'Creating Account...' : 'Confirm & Continue with Google'}
            </button>
          </form>
        ) : (
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] uppercase tracking-wider text-[#8F8493]">or</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full rounded-full border border-white/15 bg-[#241C29] hover:bg-[#2F2536] py-3 text-sm font-semibold text-white transition disabled:opacity-45"
            >
              Continue with Google
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
