'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { IshqyaLogo } from '@/components/IshqyaLogo';
import { adminFetch } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email('Enter a valid admin email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  totpCode: z.string().optional(),
  rememberDevice: z.boolean().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { rememberDevice: false },
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    try {
      const res = await adminFetch<{
        mfaRequired: boolean;
        accessToken: string | null;
      }>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });

      if (res.mfaRequired) {
        setMfaRequired(true);
        return;
      }

      if (res.accessToken && typeof window !== 'undefined') {
        window.sessionStorage.setItem('ishqya_admin_token', res.accessToken);
      }
      router.replace('/');
    } catch (err) {
      setServerError((err as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0B12] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#191520] p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <IshqyaLogo size={54} showWordmark showTagline />
          <p className="text-xs text-[#FF7EB3] font-semibold tracking-wider uppercase pt-1">
            Admin &amp; Trust Console
          </p>
        </div>

        {serverError && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#B8AEBB]">
              Admin Email
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5">
              <Mail className="w-4 h-4 text-[#B8AEBB]" />
              <input
                type="email"
                placeholder="admin@ishqya.com"
                {...register('email')}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-400">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#B8AEBB]">
              Password
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#241C29] px-3.5 py-2.5">
              <Lock className="w-4 h-4 text-[#B8AEBB]" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••••••"
                {...register('password')}
                className="w-full bg-transparent text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-[#B8AEBB] hover:text-white transition"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-400">{errors.password.message}</p>
            )}
          </div>

          {mfaRequired && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#FF7EB3]">
                Authenticator TOTP Code (6 digits)
              </label>
              <input
                type="text"
                maxLength={6}
                placeholder="000000"
                {...register('totpCode')}
                className="w-full rounded-xl border border-[#FF3D71]/50 bg-[#241C29] px-3.5 py-2.5 text-center text-base tracking-[0.4em] font-bold text-white focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-[#B8AEBB] cursor-pointer">
              <input
                type="checkbox"
                {...register('rememberDevice')}
                className="rounded border-white/20 bg-[#241C29]"
              />
              Remember device (14 days)
            </label>
            <button
              type="button"
              onClick={() => setForgotNotice(true)}
              className="text-[#FF7EB3] hover:underline"
            >
              Forgot password?
            </button>
          </div>

          {forgotNotice && (
            <p className="text-xs text-[#B8AEBB] bg-white/5 rounded-xl p-3">
              Admin password resets must be authorized by a Super Admin to
              prevent unauthorized account takeover.
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] py-3 text-sm font-semibold text-white shadow-lg hover:opacity-95 disabled:opacity-50"
          >
            {isSubmitting
              ? 'Authenticating...'
              : mfaRequired
                ? 'Verify MFA & Sign In'
                : 'Sign In to Admin Console'}
          </button>
        </form>
      </div>
    </div>
  );
}
