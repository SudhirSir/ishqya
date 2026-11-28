import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { Chip } from '@/components/ui/Chip';
import { INTEREST_OPTIONS } from '@/constants/options';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function OnboardingInterestsScreen() {
  const router = useRouter();
  const interests = useOnboardingStore((s) => s.interests);
  const toggleArrayItem = useOnboardingStore((s) => s.toggleArrayItem);

  return (
    <OnboardingStepLayout
      step={6}
      title="Pick your interests"
      subtitle="Select at least 3 interests to power your discovery feed and conversation starters."
      ctaDisabled={interests.length < 3}
      onNext={() => router.push('/(onboarding)/location')}
    >
      <Text style={styles.counter}>
        {interests.length} selected {interests.length < 3 ? '(minimum 3)' : '✓'}
      </Text>

      <View style={styles.wrap}>
        {INTEREST_OPTIONS.map((item) => (
          <Chip
            key={item}
            label={item}
            selected={interests.includes(item)}
            onPress={() => toggleArrayItem('interests', item)}
          />
        ))}
      </View>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
  counter: {
    ...typography.label,
    color: colors.accent,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
