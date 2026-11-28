import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { GlassCard } from '@/components/ui/GlassCard';
import { TextField } from '@/components/ui/TextField';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function OnboardingLocationScreen() {
  const router = useRouter();
  const city = useOnboardingStore((s) => s.city);
  const enableApprox = useOnboardingStore((s) => s.enableApproximateLocation);
  const setField = useOnboardingStore((s) => s.setField);
  const updatePrivacy = useOnboardingStore((s) => s.updatePrivacy);

  const handleToggleApprox = (value: boolean) => {
    setField('enableApproximateLocation', value);
    updatePrivacy('showApproximateDistance', value);
  };

  return (
    <OnboardingStepLayout
      step={7}
      title="Location preferences"
      subtitle="ISHQYA never exposes your exact location. Share only your city or approximate distance if you choose."
      onNext={() => router.push('/(onboarding)/privacy')}
    >
      <TextField
        label="City or Region (Optional)"
        placeholder="e.g. Bengaluru, Mumbai, Delhi"
        value={city}
        onChangeText={(val) => setField('city', val)}
        prefix={<Ionicons name="location-outline" size={18} color={colors.accent} />}
      />

      <GlassCard>
        <View style={styles.row}>
          <View style={styles.textWrap}>
            <Text style={styles.title}>Enable approximate distance</Text>
            <Text style={styles.sub}>
              Off by default. When enabled, others only see rounded distance bands,
              never precise coordinates.
            </Text>
          </View>
          <Switch
            value={enableApprox}
            onValueChange={handleToggleApprox}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={colors.textPrimary}
          />
        </View>
      </GlassCard>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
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
