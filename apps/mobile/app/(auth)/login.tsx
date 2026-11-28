import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { IshqyaLogo } from '@/components/brand/IshqyaLogo';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, radius, spacing, typography } from '@/theme';

export default function LoginScreen() {
  const router = useRouter();
  const mode = useAuthStore((s) => s.mode);
  const setMode = useAuthStore((s) => s.setMode);

  const isSignup = mode === 'signup';

  const handleContinue = () => {
    if (isSignup) {
      router.push('/(auth)/age-assurance');
    } else {
      router.push('/(auth)/phone');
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
            ? 'Start with quick mobile verification and 18+ age assurance.'
            : 'Sign in with your verified mobile number.'}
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
          We use one-time SMS verification instead of passwords. Your phone number
          is never shown on your public profile.
        </Text>
      </GlassCard>

      <View style={styles.actions}>
        <GradientButton
          title="Continue with Mobile Number"
          onPress={handleContinue}
          leftIcon={<Ionicons name="call-outline" size={18} color={colors.textPrimary} />}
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
  },
});
