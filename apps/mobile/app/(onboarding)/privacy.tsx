import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function OnboardingPrivacyScreen() {
  const router = useRouter();
  const privacy = useOnboardingStore((s) => s.privacy);
  const updatePrivacy = useOnboardingStore((s) => s.updatePrivacy);

  const items: {
    key: keyof typeof privacy;
    title: string;
    subtitle: string;
  }[] = [
    {
      key: 'showAge',
      title: 'Display my age on profile',
      subtitle: 'Private by default. Only verified adult status is required.',
    },
    {
      key: 'showOnlineStatus',
      title: 'Show availability indicator',
      subtitle: 'Let matches know when you are available to chat or call.',
    },
    {
      key: 'allowMessageRequests',
      title: 'Allow message requests',
      subtitle: 'Control whether non-matched users can send an intro request.',
    },
    {
      key: 'readReceipts',
      title: 'Read receipts',
      subtitle: 'Show when you have read a private message.',
    },
  ];

  return (
    <OnboardingStepLayout
      step={8}
      title="Privacy controls"
      subtitle="Sensitive attributes are private by default. You are always in control."
      onNext={() => router.push('/(onboarding)/notifications')}
    >
      <View style={styles.list}>
        {items.map((item) => (
          <GlassCard key={item.key} style={styles.card}>
            <View style={styles.row}>
              <View style={styles.textWrap}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.sub}>{item.subtitle}</Text>
              </View>
              <Switch
                value={privacy[item.key]}
                onValueChange={(v) => updatePrivacy(item.key, v)}
                trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
                thumbColor={colors.textPrimary}
              />
            </View>
          </GlassCard>
        ))}
      </View>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  sub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
