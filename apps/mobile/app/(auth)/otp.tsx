import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { TextField } from '@/components/ui/TextField';
import { GradientButton } from '@/components/ui/GradientButton';
import { apiClient, ApiError } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function OtpScreen() {
  const router = useRouter();
  const mode = useAuthStore((s) => s.mode);
  const countryCode = useAuthStore((s) => s.countryCode);
  const phoneNumber = useAuthStore((s) => s.phoneNumber);
  const isAgeConfirmed = useAuthStore((s) => s.isAgeConfirmed);
  const setSession = useAuthStore((s) => s.setSession);
  const beginOnboarding = useAuthStore((s) => s.beginOnboarding);
  const completeAuth = useAuthStore((s) => s.completeAuth);
  const birthYearStr = useOnboardingStore((s) => s.birthYear);

  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const isValidOtp = otp.replace(/[^0-9]/g, '').length === 6;

  const handleVerify = async () => {
    if (!isValidOtp || loading) return;
    setLoading(true);
    setErrorMsg(undefined);
    try {
      const res = await apiClient.verifyOtp({
        countryCode,
        phoneNumber,
        code: otp,
        birthYear: birthYearStr ? Number(birthYearStr) : undefined,
        isAgeConfirmed: mode === 'signup' ? isAgeConfirmed : undefined,
      });
      setSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        userId: res.user.id,
      });
      if (res.isNewUser || !res.user.onboardingComplete) {
        beginOnboarding();
        router.replace('/(onboarding)/profile');
      } else {
        completeAuth();
        router.replace('/(tabs)/home');
      }
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        setErrorMsg(err.message);
      } else {
        // Backend offline in UI preview mode: allow local Phase 1 navigation
        if (mode === 'signup') {
          beginOnboarding();
          router.replace('/(onboarding)/profile');
        } else {
          completeAuth();
          router.replace('/(tabs)/home');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scroll keyboardAvoiding contentContainerStyle={styles.content}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backBtn}
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
      </Pressable>

      <View style={styles.header}>
        <Text style={styles.title}>Enter verification code</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code for {countryCode} {phoneNumber || 'your number'}.
        </Text>
      </View>

      <TextField
        label="6-Digit OTP"
        placeholder="• • • • • •"
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={(val) => setOtp(val.replace(/[^0-9]/g, ''))}
        error={errorMsg}
        style={styles.otpInput}
      />

      <GlassCard style={styles.noticeCard}>
        <View style={styles.noticeRow}>
          <Ionicons name="information-circle-outline" size={18} color={colors.accent} />
          <Text style={styles.noticeTitle}>Phase 1 UI Foundation</Text>
        </View>
        <Text style={styles.noticeText}>
          Live SMS OTP delivery and JWT verification will connect to the NestJS
          Auth module in Phase 2. Enter any 6 digits to continue the UI flow.
        </Text>
      </GlassCard>

      <Pressable
        disabled={countdown > 0}
        onPress={() => setCountdown(30)}
        style={styles.resendBtn}
      >
        <Text style={[styles.resendText, countdown > 0 && styles.resendDisabled]}>
          {countdown > 0 ? `Resend code in ${countdown}s` : 'Resend verification code'}
        </Text>
      </Pressable>

      <View style={styles.footer}>
        <GradientButton
          title="Verify & Continue"
          disabled={!isValidOtp}
          loading={loading}
          onPress={handleVerify}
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
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  header: {
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  otpInput: {
    letterSpacing: 10,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  noticeCard: {
    gap: spacing.xs,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  noticeTitle: {
    ...typography.label,
    color: colors.accent,
  },
  noticeText: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  resendBtn: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
  resendText: {
    ...typography.bodyMedium,
    color: colors.accent,
  },
  resendDisabled: {
    color: colors.textMuted,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
});
