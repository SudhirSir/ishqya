import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, spacing, typography } from '@/theme';

const FALLBACK_PLANS = [
  {
    code: 'ishqya_plus_monthly',
    name: 'ISHQYA Plus (Monthly)',
    priceMinor: 29900,
    currency: 'INR',
    intervalDays: 30,
    features: [
      'Unlimited Discovery likes',
      '5 Super Likes per week',
      '1 Profile Boost per month',
      'Advanced language & intent filters',
    ],
  },
  {
    code: 'ishqya_plus_quarterly',
    name: 'ISHQYA Plus (3 Months)',
    priceMinor: 69900,
    currency: 'INR',
    intervalDays: 90,
    features: [
      'Everything in Monthly',
      'Priority Random Video Chat matching',
      '3 Profile Boosts total',
    ],
  },
];

function buildIdempotencyKey(planCode: string): string {
  return `chk_${Date.now()}_${planCode}`;
}

export default function PremiumScreen() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);

  const plansQuery = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => apiClient.getSubscriptionPlans(),
  });

  const plans = plansQuery.data?.items ?? FALLBACK_PLANS;

  const handleSelectPlan = async (planCode: string, planName: string) => {
    if (!accessToken) {
      Alert.alert(
        'Sign In Required',
        'Sign in with a verified account to manage memberships.'
      );
      return;
    }
    try {
      const idempotencyKey = buildIdempotencyKey(planCode);
      await apiClient.createCheckout(accessToken, planCode, idempotencyKey);
      Alert.alert(
        'Checkout Initialized',
        `Server-verified checkout created for ${planName}. Complete payment via configured app-store or Razorpay provider.`
      );
    } catch (err) {
      Alert.alert('Checkout Error', (err as Error).message);
    }
  };

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>ISHQYA Plus</Text>
        <View style={styles.placeholder} />
      </View>

      <GlassCard glow style={styles.hero}>
        <Ionicons name="sparkles" size={28} color={colors.accent} />
        <Text style={styles.heroTitle}>Transparent Membership</Text>
        <Text style={styles.heroSub}>
          No hidden fees, no fake urgency. Safety, blocking, reporting, and
          verification are always free.
        </Text>
      </GlassCard>

      {plans.map((plan) => (
        <GlassCard key={plan.code} style={styles.planCard}>
          <View style={styles.planHeader}>
            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.planPrice}>
              ₹{(plan.priceMinor / 100).toFixed(0)}
            </Text>
          </View>
          <View style={styles.featuresList}>
            {plan.features.map((f) => (
              <View key={f} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>
          <GradientButton
            title={`Choose ${plan.name}`}
            onPress={() => handleSelectPlan(plan.code, plan.name)}
          />
        </GlassCard>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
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
  placeholder: {
    width: 40,
    height: 40,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
  },
  heroTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  heroSub: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  planCard: {
    gap: spacing.md,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planName: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  planPrice: {
    ...typography.h2,
    color: colors.accent,
  },
  featuresList: {
    gap: spacing.xs,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  featureText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
