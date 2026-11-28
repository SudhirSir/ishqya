import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { TextField } from '@/components/ui/TextField';
import { GradientButton } from '@/components/ui/GradientButton';
import { calculateAgeFromBirthYear } from '@/constants/options';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function AgeAssuranceScreen() {
  const router = useRouter();
  const setAgeConfirmed = useAuthStore((s) => s.setAgeConfirmed);
  const birthYear = useOnboardingStore((s) => s.birthYear);
  const setField = useOnboardingStore((s) => s.setField);

  const [confirmed18Plus, setConfirmed18Plus] = useState(false);

  const calculatedAge = useMemo(
    () => calculateAgeFromBirthYear(birthYear),
    [birthYear]
  );

  const isUnderage = calculatedAge !== null && calculatedAge < 18;
  const isEligible =
    calculatedAge !== null && calculatedAge >= 18 && confirmed18Plus;

  const handleContinue = () => {
    if (!isEligible) return;
    setAgeConfirmed(true);
    router.push('/(auth)/phone');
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
        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={16} color={colors.accent} />
          <Text style={styles.badgeText}>18+ ADULT COMMUNITY</Text>
        </View>
        <Text style={styles.title}>Age Assurance</Text>
        <Text style={styles.subtitle}>
          ISHQYA is strictly for adults aged 18 and above. Underage accounts are
          not permitted.
        </Text>
      </View>

      <TextField
        label="Year of Birth"
        placeholder="e.g. 1999"
        keyboardType="number-pad"
        maxLength={4}
        value={birthYear}
        onChangeText={(val) => setField('birthYear', val.replace(/[^0-9]/g, ''))}
        helperText="Your exact birth year is kept private unless you choose to display your age."
        error={
          isUnderage
            ? 'You must be at least 18 years old to use ISHQYA.'
            : undefined
        }
      />

      {isUnderage && (
        <GlassCard style={styles.blockedCard}>
          <View style={styles.blockedRow}>
            <Ionicons name="alert-circle" size={20} color={colors.danger} />
            <Text style={styles.blockedTitle}>Account Eligibility Blocked</Text>
          </View>
          <Text style={styles.blockedBody}>
            We cannot create an account for anyone under 18. Thank you for
            understanding our safety commitment.
          </Text>
        </GlassCard>
      )}

      <GlassCard style={styles.confirmCard}>
        <View style={styles.switchRow}>
          <View style={styles.switchTextWrap}>
            <Text style={styles.switchTitle}>I confirm I am 18 years or older</Text>
            <Text style={styles.switchSubtitle}>
              Additional age verification may be required for certain features.
            </Text>
          </View>
          <Switch
            value={confirmed18Plus}
            onValueChange={setConfirmed18Plus}
            trackColor={{ false: colors.surfaceSecondary, true: colors.primary }}
            thumbColor={colors.textPrimary}
          />
        </View>
      </GlassCard>

      <View style={styles.footer}>
        <GradientButton
          title="Confirm & Continue"
          disabled={!isEligible}
          onPress={handleContinue}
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
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(255, 61, 113, 0.14)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderGlow,
  },
  badgeText: {
    ...typography.micro,
    color: colors.accent,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  blockedCard: {
    borderColor: 'rgba(239, 68, 68, 0.5)',
    gap: spacing.xs,
  },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  blockedTitle: {
    ...typography.bodyMedium,
    color: colors.danger,
  },
  blockedBody: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  confirmCard: {
    padding: spacing.lg,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchTextWrap: {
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
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
});
