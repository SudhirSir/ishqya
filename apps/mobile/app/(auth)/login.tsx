import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { TextField } from '@/components/ui/TextField';
import { IshqyaLogo } from '@/components/brand/IshqyaLogo';
import { calculateAgeFromBirthYear } from '@/constants/options';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, radius, spacing, typography } from '@/theme';

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';

async function loadGoogleGsiScript(): Promise<void> {
  const w = window as unknown as {
    google?: { accounts?: { oauth2?: { initTokenClient: unknown } } };
  };
  if (w.google?.accounts?.oauth2?.initTokenClient) return;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Sign-In script.')),
        { once: true }
      );
      return;
    }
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

async function requestGoogleAccessTokenOnWeb(clientId: string): Promise<string> {
  await loadGoogleGsiScript();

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

  const oauth2 = w.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services did not initialize.');
  }

  return new Promise<string>((resolve, reject) => {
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
        reject(new Error(err.message || err.type || 'Google sign-in was cancelled.'));
      },
    });
    client.requestAccessToken();
  });
}

export default function LoginScreen() {
  const router = useRouter();
  const mode = useAuthStore((s) => s.mode);
  const setMode = useAuthStore((s) => s.setMode);
  const setSession = useAuthStore((s) => s.setSession);
  const setAgeConfirmed = useAuthStore((s) => s.setAgeConfirmed);
  const beginOnboarding = useAuthStore((s) => s.beginOnboarding);
  const completeAuth = useAuthStore((s) => s.completeAuth);
  const birthYear = useOnboardingStore((s) => s.birthYear);
  const setOnboardingField = useOnboardingStore((s) => s.setField);

  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [pendingGoogleTokens, setPendingGoogleTokens] = useState<{
    idToken?: string;
    accessToken?: string;
  } | null>(null);
  const [pendingGoogleEmail, setPendingGoogleEmail] = useState<string | null>(null);
  const [confirmed18Plus, setConfirmed18Plus] = useState(false);

  const isSignup = mode === 'signup';
  const calculatedAge = useMemo(
    () => calculateAgeFromBirthYear(birthYear),
    [birthYear]
  );
  const isUnderage = calculatedAge !== null && calculatedAge < 18;

  const handleContinue = () => {
    if (isSignup) {
      router.push('/(auth)/age-assurance');
    } else {
      router.push('/(auth)/phone');
    }
  };

  const completeGoogleSignIn = useCallback(
    async (
      googleTokens: { idToken?: string; accessToken?: string },
      agePayload?: { birthYear: number; isAgeConfirmed: boolean }
    ) => {
      const res = await apiClient.googleAuth({
        ...googleTokens,
        ...agePayload,
      });

      if ('requiresAgeConfirmation' in res && res.requiresAgeConfirmation) {
        setPendingGoogleTokens(googleTokens);
        setPendingGoogleEmail(res.googleProfile.email);
        return;
      }

      if ('accessToken' in res) {
        setSession({
          accessToken: res.accessToken,
          refreshToken: res.refreshToken,
          userId: res.user.id,
        });
        setAgeConfirmed(res.user.isAgeConfirmed);
        if (res.isNewUser || !res.user.onboardingComplete) {
          beginOnboarding();
          router.replace('/(onboarding)/profile');
        } else {
          completeAuth();
          router.replace('/(tabs)/home');
        }
      }
    },
    [beginOnboarding, completeAuth, router, setAgeConfirmed, setSession]
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const handleDeepLink = async (url: string | null) => {
      if (!url || !url.startsWith('ishqya://auth')) return;
      const queryPart = url.split('?')[1] ?? '';
      const params = new URLSearchParams(queryPart);
      const oauthError = params.get('error');
      const idToken = params.get('id_token') ?? undefined;
      const accessToken = params.get('access_token') ?? undefined;

      if (oauthError) {
        setGoogleLoading(false);
        setGoogleError(`Google sign-in failed: ${oauthError}`);
        return;
      }
      if (!idToken && !accessToken) return;

      setGoogleLoading(true);
      setGoogleError(null);
      try {
        await completeGoogleSignIn({ idToken, accessToken });
      } catch (err) {
        setGoogleError((err as Error).message);
      } finally {
        setGoogleLoading(false);
      }
    };

    const sub = Linking.addEventListener('url', (event) => {
      void handleDeepLink(event.url);
    });
    void Linking.getInitialURL().then((url) => handleDeepLink(url));

    return () => {
      sub.remove();
    };
  }, [completeGoogleSignIn]);

  const handleGooglePress = async () => {
    setGoogleError(null);
    if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith('replace-with-')) {
      setGoogleError(
        'Google Sign-In is not configured yet. Set EXPO_PUBLIC_GOOGLE_CLIENT_ID in .env.'
      );
      return;
    }

    if (Platform.OS !== 'web') {
      const apiBase =
        process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://ishqya.fly.dev/api/v1';
      const callbackUrl = `${apiBase.replace(/\/+$/, '')}/auth/google/mobile-callback`;
      const authUrl =
        `https://accounts.google.com/o/oauth2/v2/auth` +
        `?client_id=${encodeURIComponent(GOOGLE_CLIENT_ID)}` +
        `&redirect_uri=${encodeURIComponent(callbackUrl)}` +
        `&response_type=code` +
        `&scope=${encodeURIComponent('openid email profile')}` +
        `&prompt=select_account`;

      setGoogleLoading(true);
      try {
        await Linking.openURL(authUrl);
      } catch (err) {
        setGoogleLoading(false);
        setGoogleError((err as Error).message);
      }
      return;
    }

    setGoogleLoading(true);
    try {
      const token = await requestGoogleAccessTokenOnWeb(GOOGLE_CLIENT_ID);
      await completeGoogleSignIn({ accessToken: token });
    } catch (err) {
      setGoogleError((err as Error).message);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleConfirmGoogleAge = async () => {
    if (!pendingGoogleTokens || !calculatedAge || calculatedAge < 18 || !confirmed18Plus) {
      return;
    }
    setGoogleError(null);
    setGoogleLoading(true);
    try {
      await completeGoogleSignIn(pendingGoogleTokens, {
        birthYear: Number(birthYear),
        isAgeConfirmed: true,
      });
    } catch (err) {
      setGoogleError((err as Error).message);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.header}>
        <IshqyaLogo size={58} />
        <Text style={styles.title}>
          {isSignup ? 'Create your ISHQYA account' : 'Welcome back'}
        </Text>
        <Text style={styles.subtitle}>
          {isSignup
            ? 'Start with quick mobile verification, Google, and 18+ age assurance.'
            : 'Sign in with your verified mobile number or Google account.'}
        </Text>
      </View>

      {/* Mode Switcher */}
      <View style={styles.segmented}>
        <Pressable
          onPress={() => setMode('signup')}
          style={[styles.segment, isSignup && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, isSignup && styles.segmentTextActive]}>
            Sign Up
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode('login')}
          style={[styles.segment, !isSignup && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, !isSignup && styles.segmentTextActive]}>
            Log In
          </Text>
        </Pressable>
      </View>

      <GlassCard glow style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="lock-closed-outline" size={20} color={colors.accent} />
          <Text style={styles.infoTitle}>Passwordless & Secure</Text>
        </View>
        <Text style={styles.infoBody}>
          Sign in with one-time SMS verification or your verified Google account.
          Your phone number and email are never shown on your public profile.
        </Text>
      </GlassCard>

      {pendingGoogleTokens && (
        <GlassCard glow style={styles.infoCard}>
          <Text style={styles.infoTitle}>
            Confirm 18+ Age ({pendingGoogleEmail})
          </Text>
          <TextField
            label="Year of Birth"
            placeholder="e.g. 1999"
            keyboardType="number-pad"
            maxLength={4}
            value={birthYear}
            onChangeText={(val) =>
              setOnboardingField('birthYear', val.replace(/[^0-9]/g, ''))
            }
            error={
              isUnderage
                ? 'You must be at least 18 years old to use ISHQYA.'
                : undefined
            }
          />
          <View style={styles.switchRow}>
            <Text style={styles.infoBody}>I confirm I am 18 years or older</Text>
            <Switch
              value={confirmed18Plus}
              onValueChange={setConfirmed18Plus}
              trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
              thumbColor={colors.textPrimary}
            />
          </View>
          <GradientButton
            title={googleLoading ? 'Creating Account...' : 'Confirm & Continue'}
            onPress={handleConfirmGoogleAge}
            disabled={
              googleLoading ||
              isUnderage ||
              calculatedAge === null ||
              !confirmed18Plus
            }
          />
        </GlassCard>
      )}

      {googleError && (
        <GlassCard style={styles.errorCard}>
          <Text style={styles.errorText}>{googleError}</Text>
        </GlassCard>
      )}

      <View style={styles.actions}>
        <GradientButton
          title="Continue with Mobile Number"
          onPress={handleContinue}
          leftIcon={<Ionicons name="call-outline" size={18} color={colors.textPrimary} />}
        />
        <GradientButton
          title={googleLoading ? 'Connecting Google...' : 'Continue with Google'}
          variant="secondary"
          onPress={handleGooglePress}
          disabled={googleLoading}
          leftIcon={<Ionicons name="logo-google" size={18} color={colors.textPrimary} />}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    paddingTop: spacing.sm,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: colors.surfaceElevated,
  },
  segmentText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  segmentTextActive: {
    color: colors.textPrimary,
  },
  infoCard: {
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  infoBody: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actions: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
    gap: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  errorCard: {
    borderColor: colors.danger,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});
