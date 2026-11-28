import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { IshqyaLogo } from '@/components/brand/IshqyaLogo';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, spacing, typography } from '@/theme';

const HIGHLIGHTS: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}[] = [
  {
    icon: 'heart-half-outline',
    title: 'Intentional Discovery',
    subtitle: 'Match through shared interests, languages, and mutual chemistry.',
  },
  {
    icon: 'videocam-outline',
    title: 'Random Video Chat & Live Rooms',
    subtitle: 'Break the ice with spontaneous 1-on-1 video chat and curated live rooms.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Safety & Privacy First',
    subtitle: '18+ adult community with private-by-default profile controls.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const setMode = useAuthStore((s) => s.setMode);

  const handleStart = (mode: 'signup' | 'login') => {
    setMode(mode);
    router.push('/(auth)/login');
  };

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <IshqyaLogo size={88} showWordmark showTagline />
      </View>

      <View style={styles.highlights}>
        {HIGHLIGHTS.map((item) => (
          <GlassCard key={item.title} style={styles.featureCard}>
            <View style={styles.featureRow}>
              <View style={styles.iconBadge}>
                <Ionicons name={item.icon} size={22} color={colors.accent} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureSubtitle}>{item.subtitle}</Text>
              </View>
            </View>
          </GlassCard>
        ))}
      </View>

      <View style={styles.footer}>
        <GradientButton
          title="Get Started"
          onPress={() => handleStart('signup')}
          testID="welcome-get-started"
        />
        <GradientButton
          title="I already have an account"
          variant="secondary"
          onPress={() => handleStart('login')}
          testID="welcome-login"
        />
        <Text style={styles.legalText}>
          Adults 18+ only. By continuing, you agree to ISHQYA&apos;s Community
          Guidelines and Privacy-First Policy.
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
    gap: spacing.xxl,
  },
  hero: {
    alignItems: 'center',
    paddingTop: spacing.lg,
  },
  highlights: {
    gap: spacing.md,
  },
  featureCard: {
    padding: spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 61, 113, 0.14)',
    borderWidth: 1,
    borderColor: colors.borderGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  featureSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  footer: {
    gap: spacing.md,
  },
  legalText: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
