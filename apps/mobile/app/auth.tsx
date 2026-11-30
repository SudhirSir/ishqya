import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { colors, spacing, typography } from '@/theme';

export default function GoogleAuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id_token?: string;
    access_token?: string;
    error?: string;
  }>();

  const setSession = useAuthStore((s) => s.setSession);
  const setAgeConfirmed = useAuthStore((s) => s.setAgeConfirmed);
  const beginOnboarding = useAuthStore((s) => s.beginOnboarding);
  const completeAuth = useAuthStore((s) => s.completeAuth);
  const birthYear = useOnboardingStore((s) => s.birthYear);
  const setOnboardingField = useOnboardingStore((s) => s.setField);

  const paramError = params.error
    ? `Google sign-in failed: ${params.error}`
    : !params.id_token && !params.access_token
      ? 'Missing Google authentication token.'
      : null;

  const [loading, setLoading] = useState(!paramError);
  const [error, setError] = useState<string | null>(paramError);
  const [requiresAge, setRequiresAge] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [confirmed18Plus, setConfirmed18Plus] = useState(false);

  const calculatedAge = useMemo(
    () => calculateAgeFromBirthYear(birthYear),
    [birthYear]
  );
  const isUnderage = calculatedAge !== null && calculatedAge < 18;

  const completeSignIn = async (agePayload?: {
    birthYear: number;
    isAgeConfirmed: boolean;
  }) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.googleAuth({
        idToken: params.id_token,
        accessToken: params.access_token,
        ...agePayload,
      });

      if ('requiresAgeConfirmation' in res && res.requiresAgeConfirmation) {
        setEmail(res.googleProfile.email);
        setRequiresAge(true);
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
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramError) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiClient.googleAuth({
          idToken: params.id_token,
          accessToken: params.access_token,
        });
        if (cancelled) return;

        if ('requiresAgeConfirmation' in res && res.requiresAgeConfirmation) {
          setEmail(res.googleProfile.email);
          setRequiresAge(true);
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
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramError, params.access_token, params.id_token]);

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IshqyaLogo size={58} />
        <Text style={styles.title}>Google Sign-In</Text>
      </View>

      {loading && !requiresAge && (
        <GlassCard glow style={styles.card}>
          <Text style={styles.body}>Completing your Google sign-in...</Text>
        </GlassCard>
      )}

      {requiresAge && (
        <GlassCard glow style={styles.card}>
          <View style={styles.row}>
            <Ionicons name="shield-checkmark" size={20} color={colors.accent} />
            <Text style={styles.cardTitle}>Confirm 18+ Age ({email})</Text>
          </View>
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
            <Text style={styles.body}>I confirm I am 18 years or older</Text>
            <Switch
              value={confirmed18Plus}
              onValueChange={setConfirmed18Plus}
              trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
              thumbColor={colors.textPrimary}
            />
          </View>
          <GradientButton
            title={loading ? 'Creating Account...' : 'Confirm & Continue'}
            disabled={
              loading || isUnderage || calculatedAge === null || !confirmed18Plus
            }
            onPress={() =>
              void completeSignIn({
                birthYear: Number(birthYear),
                isAgeConfirmed: true,
              })
            }
          />
        </GlassCard>
      )}

      {error && (
        <GlassCard style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <GradientButton
            title="Back to Login"
            variant="secondary"
            onPress={() => router.replace('/(auth)/login')}
          />
        </GlassCard>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  card: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  errorCard: {
    borderColor: colors.danger,
    gap: spacing.md,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});
