import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { Chip } from '@/components/ui/Chip';
import { DATING_INTENT_OPTIONS, GENDER_OPTIONS } from '@/constants/options';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, radius, spacing, typography } from '@/theme';

export default function OnboardingDatingPreferencesScreen() {
  const router = useRouter();
  const datingPreferences = useOnboardingStore((s) => s.datingPreferences);
  const datingIntent = useOnboardingStore((s) => s.datingIntent);
  const toggleArrayItem = useOnboardingStore((s) => s.toggleArrayItem);
  const setField = useOnboardingStore((s) => s.setField);

  const canContinue = datingPreferences.length > 0 && datingIntent !== null;

  return (
    <OnboardingStepLayout
      step={4}
      title="Who would you like to meet?"
      subtitle="Select one or more preferences and what kind of connection you're looking for."
      ctaDisabled={!canContinue}
      onNext={() => router.push('/(onboarding)/languages')}
    >
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Interested in meeting</Text>
        <View style={styles.chipsWrap}>
          {GENDER_OPTIONS.filter((o) => o.value !== 'prefer_not_to_say').map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={datingPreferences.includes(option.value)}
              onPress={() => toggleArrayItem('datingPreferences', option.value)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>What brings you to ISHQYA?</Text>
        <View style={styles.intentList}>
          {DATING_INTENT_OPTIONS.map((item) => {
            const active = datingIntent === item.value;
            return (
              <Pressable
                key={item.value}
                onPress={() => setField('datingIntent', item.value)}
                style={[styles.intentCard, active && styles.intentCardActive]}
              >
                <Text style={styles.intentTitle}>{item.label}</Text>
                <Text style={styles.intentSub}>{item.subtitle}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  intentList: {
    gap: spacing.sm,
  },
  intentCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 2,
  },
  intentCardActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(255, 61, 113, 0.1)',
  },
  intentTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  intentSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
