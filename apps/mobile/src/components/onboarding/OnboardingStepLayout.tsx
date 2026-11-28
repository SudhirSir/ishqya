import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { GradientButton } from '@/components/ui/GradientButton';
import { colors, spacing, typography } from '@/theme';

interface OnboardingStepLayoutProps {
  step: number;
  totalSteps?: number;
  title: string;
  subtitle: string;
  ctaLabel?: string;
  ctaDisabled?: boolean;
  onNext: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  canGoBack?: boolean;
  children: React.ReactNode;
}

export function OnboardingStepLayout({
  step,
  totalSteps = 9,
  title,
  subtitle,
  ctaLabel = 'Continue',
  ctaDisabled = false,
  onNext,
  secondaryLabel,
  onSecondary,
  canGoBack = true,
  children,
}: OnboardingStepLayoutProps) {
  const router = useRouter();

  return (
    <ScreenContainer scroll keyboardAvoiding contentContainerStyle={styles.content}>
      <View style={styles.topSection}>
        <View style={styles.navRow}>
          {canGoBack ? (
            <Pressable
              onPress={() => router.back()}
              style={styles.backBtn}
              accessibilityLabel="Previous step"
            >
              <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
            </Pressable>
          ) : (
            <View style={styles.placeholderBtn} />
          )}
          <Text style={styles.stepLabel}>
            Step {step} of {totalSteps}
          </Text>
          <View style={styles.placeholderBtn} />
        </View>

        <ProgressBar progress={step / totalSteps} />

        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>

      <View style={styles.body}>{children}</View>

      <View style={styles.footer}>
        <GradientButton
          title={ctaLabel}
          disabled={ctaDisabled}
          onPress={onNext}
        />
        {secondaryLabel && onSecondary && (
          <GradientButton
            title={secondaryLabel}
            variant="ghost"
            onPress={onSecondary}
          />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  topSection: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderBtn: {
    width: 40,
    height: 40,
  },
  stepLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  body: {
    flex: 1,
    gap: spacing.lg,
  },
  footer: {
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
});
