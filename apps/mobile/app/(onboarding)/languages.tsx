import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { Chip } from '@/components/ui/Chip';
import { LANGUAGE_OPTIONS } from '@/constants/options';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { spacing } from '@/theme';

export default function OnboardingLanguagesScreen() {
  const router = useRouter();
  const languages = useOnboardingStore((s) => s.languages);
  const toggleArrayItem = useOnboardingStore((s) => s.toggleArrayItem);

  return (
    <OnboardingStepLayout
      step={5}
      title="Languages you speak"
      subtitle="We use this for Random Video Chat matching and live audio rooms."
      ctaDisabled={languages.length === 0}
      onNext={() => router.push('/(onboarding)/interests')}
    >
      <View style={styles.wrap}>
        {LANGUAGE_OPTIONS.map((lang) => (
          <Chip
            key={lang}
            label={lang}
            selected={languages.includes(lang)}
            onPress={() => toggleArrayItem('languages', lang)}
          />
        ))}
      </View>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
