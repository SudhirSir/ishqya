import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { Chip } from '@/components/ui/Chip';
import { GradientButton } from '@/components/ui/GradientButton';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, gradients, radius, spacing, typography } from '@/theme';

type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export default function ProfileScreen() {
  const router = useRouter();
  const signOut = useAuthStore((s) => s.signOut);
  const accessToken = useAuthStore((s) => s.accessToken);
  const onboarding = useOnboardingStore();
  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>('UNVERIFIED');

  useEffect(() => {
    if (!accessToken) return;
    apiClient
      .getMyVerification(accessToken)
      .then((res) => {
        const latest = res.items?.[0]?.status;
        if (latest) setVerificationStatus(latest);
      })
      .catch(() => {});
  }, [accessToken]);

  const displayName = onboarding.displayName.trim() || 'ISHQYA Member';
  const username = onboarding.username || 'ishqya_user';

  const handleSignOut = () => {
    signOut();
    onboarding.resetOnboarding();
    router.replace('/(auth)/welcome');
  };

  const menuItems: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    onPress: () => void;
  }[] = [
    {
      icon: 'create-outline',
      title: 'Edit Profile & Photos',
      subtitle: 'Update bio, photos, interests, and languages',
      onPress: () => router.push('/(onboarding)/profile'),
    },
    {
      icon: 'lock-closed-outline',
      title: 'Privacy Controls',
      subtitle: `Age ${onboarding.privacy.showAge ? 'visible' : 'private'} · Distance ${onboarding.privacy.showApproximateDistance ? 'on' : 'off'}`,
      onPress: () => router.push('/(onboarding)/privacy'),
    },
    {
      icon: 'shield-checkmark-outline',
      title: 'Safety Centre & Guidelines',
      subtitle: 'Verification, blocking, reporting & 18+ safety',
      onPress: () => router.push('/safety'),
    },
    {
      icon: 'sparkles-outline',
      title: 'ISHQYA Premium',
      subtitle: 'Transparent membership & boosts',
      onPress: () => router.push('/premium'),
    },
  ];

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      {/* Profile Header */}
      <GlassCard glow style={styles.profileCard}>
        <View style={styles.avatarWrap}>
          {onboarding.photos[0] ? (
            <Image source={{ uri: onboarding.photos[0] }} style={styles.avatar} />
          ) : (
            <LinearGradient colors={gradients.brand} style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>
                {displayName.slice(0, 1).toUpperCase()}
              </Text>
            </LinearGradient>
          )}
        </View>

        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.username}>@{username}</Text>

        <Pressable
          onPress={() => router.push('/safety')}
          style={styles.verifyPill}
        >
          <Ionicons
            name={
              verificationStatus === 'VERIFIED'
                ? 'shield-checkmark'
                : verificationStatus === 'PENDING'
                  ? 'time-outline'
                  : verificationStatus === 'REJECTED'
                    ? 'alert-circle-outline'
                    : 'shield-outline'
            }
            size={14}
            color={
              verificationStatus === 'VERIFIED'
                ? colors.accent
                : verificationStatus === 'REJECTED'
                  ? colors.danger
                  : colors.textSecondary
            }
          />
          <Text style={styles.verifyText}>
            {verificationStatus === 'VERIFIED'
              ? 'Verified Profile'
              : verificationStatus === 'PENDING'
                ? 'Verification Pending Review'
                : verificationStatus === 'REJECTED'
                  ? 'Verification Rejected — Retry'
                  : 'Verify Profile'}
          </Text>
        </Pressable>

        {onboarding.bio ? <Text style={styles.bio}>{onboarding.bio}</Text> : null}
      </GlassCard>

      {/* Interests & Languages */}
      {onboarding.interests.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interests</Text>
          <View style={styles.chipsWrap}>
            {onboarding.interests.map((item) => (
              <Chip key={item} label={item} highlighted />
            ))}
          </View>
        </View>
      )}

      {onboarding.languages.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Languages</Text>
          <View style={styles.chipsWrap}>
            {onboarding.languages.map((lang) => (
              <Chip key={lang} label={lang} />
            ))}
          </View>
        </View>
      )}

      {/* Settings & Management */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account & Safety</Text>
        <View style={styles.menuList}>
          {menuItems.map((item) => (
            <Pressable key={item.title} onPress={item.onPress} style={styles.menuRow}>
              <View style={styles.menuIcon}>
                <Ionicons name={item.icon} size={20} color={colors.accent} />
              </View>
              <View style={styles.menuText}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuSub}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </View>

      <GradientButton
        title="Sign Out"
        variant="secondary"
        onPress={handleSignOut}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  profileCard: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  avatarWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.borderGlow,
    marginBottom: spacing.xs,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    ...typography.display,
    color: colors.textPrimary,
  },
  name: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  username: {
    ...typography.caption,
    color: colors.accent,
  },
  verifyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  verifyText: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  bio: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  menuList: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 61, 113, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  menuSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
