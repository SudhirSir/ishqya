import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { Chip } from '@/components/ui/Chip';
import { GlassCard } from '@/components/ui/GlassCard';
import { GENDER_OPTIONS } from '@/constants/options';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function OnboardingIdentityScreen() {
  const router = useRouter();
  const genderIdentity = useOnboardingStore((s) => s.genderIdentity);
  const showGender = useOnboardingStore((s) => s.privacy.showGender);
  const setField = useOnboardingStore((s) => s.setField);
  const updatePrivacy = useOnboardingStore((s) => s.updatePrivacy);

  return (
    <OnboardingStepLayout
      step={3}
      title="How do you identify?"
      subtitle="Select the identity that feels right for you."
      ctaDisabled={!genderIdentity}
      onNext={() => router.push('/(onboarding)/dating-preferences')}
    >
      <View style={styles.chipsWrap}>
        {GENDER_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={genderIdentity === option.value}
            onPress={() => setField('genderIdentity', option.value)}
            style={styles.chip}
          />
        ))}
      </View>

      <GlassCard>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchTitle}>Show on my public profile</Text>
            <Text style={styles.switchSubtitle}>
              Private by default. Turn on only if you want others to see this.
            </Text>
          </View>
          <Switch
            value={showGender}
            onValueChange={(v) => updatePrivacy('showGender', v)}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={colors.textPrimary}
          />
        </View>
      </GlassCard>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    marginBottom: 2,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchText: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  switchSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
