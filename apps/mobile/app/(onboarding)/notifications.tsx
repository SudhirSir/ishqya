import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function OnboardingNotificationsScreen() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const completeAuth = useAuthStore((s) => s.completeAuth);
  const onboarding = useOnboardingStore();

  const finishOnboarding = async (enableNotifications: boolean) => {
    onboarding.setField('notificationsEnabled', enableNotifications);
    if (accessToken && onboarding.displayName && onboarding.username) {
      try {
        await Promise.all([
          apiClient.upsertProfile(accessToken, {
            displayName: onboarding.displayName,
            username: onboarding.username,
            bio: onboarding.bio,
            genderIdentity: onboarding.genderIdentity?.toUpperCase(),
            languages: onboarding.languages,
            interests: onboarding.interests,
            city: onboarding.city,
            onboardingComplete: true,
          }),
          apiClient.updatePreferences(accessToken, {
            datingPreferences: onboarding.datingPreferences.map((p) =>
              p.toUpperCase()
            ),
            datingIntent: onboarding.datingIntent?.toUpperCase(),
            preferredLanguages: onboarding.languages,
            enableApproximateLocation: onboarding.enableApproximateLocation,
            ...onboarding.privacy,
            notificationsEnabled: enableNotifications,
          }),
        ]);
      } catch {
        // Offline / local preview fallback
      }
    }
    completeAuth();
    router.replace('/(tabs)/home');
  };

  return (
    <OnboardingStepLayout
      step={9}
      title="Stay in the moment"
      subtitle="Get notified when someone matches with you, invites you to a Random Video Chat, or sends a message."
      ctaLabel="Enable Notifications & Enter ISHQYA"
      onNext={() => finishOnboarding(true)}
      secondaryLabel="Maybe later"
      onSecondary={() => finishOnboarding(false)}
    >
      <GlassCard glow style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="notifications-outline" size={32} color={colors.accent} />
        </View>
        <Text style={styles.cardTitle}>Zero spam, only real connections</Text>
        <Text style={styles.cardBody}>
          Push notification registration (FCM / APNs) will connect in Phase 2.
          You can customize alerts anytime in Profile → Settings.
        </Text>
      </GlassCard>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 61, 113, 0.14)',
    borderWidth: 1,
    borderColor: colors.borderGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cardBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
