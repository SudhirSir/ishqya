import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, gradients, radius, spacing, typography } from '@/theme';

interface RecommendationItem {
  id: string;
  displayName: string;
  username: string;
  age?: number;
  showAge: boolean;
  bio: string;
  photos: string[];
  interests: string[];
  commonInterests: string[];
  languages: string[];
  city?: string;
  isVerified: boolean;
  isAvailableNow: boolean;
}

export default function HomeScreen() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const displayName = useOnboardingStore((s) => s.displayName);
  const photos = useOnboardingStore((s) => s.photos);
  const interests = useOnboardingStore((s) => s.interests);

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    (async () => {
      setLoadingRecs(true);
      try {
        const res = await apiClient.getDiscoveryFeed(accessToken, 'all');
        if (!cancelled) {
          setRecommendations(res.items.slice(0, 4));
        }
      } catch {
        if (!cancelled) setRecommendations([]);
      } finally {
        if (!cancelled) setLoadingRecs(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const visibleRecommendations = accessToken ? recommendations : [];

  const firstName = displayName.trim().split(' ')[0] || 'there';

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.greetingRow}>
          <Pressable onPress={() => router.push('/(tabs)/profile')} style={styles.avatarWrap}>
            {photos[0] ? (
              <Image source={{ uri: photos[0] }} style={styles.avatar} />
            ) : (
              <LinearGradient colors={gradients.brand} style={styles.avatarFallback}>
                <Text style={styles.avatarInitial}>
                  {firstName.slice(0, 1).toUpperCase()}
                </Text>
              </LinearGradient>
            )}
          </Pressable>
          <View>
            <Text style={styles.greetingSub}>Good evening</Text>
            <Text style={styles.greetingName}>Hey, {firstName}</Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => router.push('/premium')}
            style={styles.premiumPill}
          >
            <Ionicons name="sparkles" size={14} color={colors.accent} />
            <Text style={styles.premiumText}>Premium</Text>
          </Pressable>

          <Pressable
            accessibilityLabel="Notifications"
            onPress={() =>
              Alert.alert('Notifications', 'You are all caught up.')
            }
            style={styles.bellBtn}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* Prominent Discover Hero */}
      <GlassCard glow style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>YOUR NEXT CRUSH IS ONE CONNECTION AWAY</Text>
        <Text style={styles.heroTitle}>Discover compatible adults near you</Text>
        <Text style={styles.heroBody}>
          Curated around your {interests.length > 0 ? `${interests.length} interests` : 'preferences'} and
          spoken languages.
        </Text>
        <GradientButton
          title="Start Discovering"
          onPress={() => router.push('/(tabs)/discover')}
          leftIcon={<Ionicons name="flame" size={18} color={colors.textPrimary} />}
        />
      </GlassCard>

      {/* Random Video Chat Quick Entry */}
      <Pressable onPress={() => router.push('/(tabs)/live')}>
        <LinearGradient
          colors={gradients.softGlow}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.crushCallBanner}
        >
          <View style={styles.crushCallIcon}>
            <Ionicons name="videocam" size={22} color={colors.textPrimary} />
          </View>
          <View style={styles.crushCallText}>
            <Text style={styles.crushCallTitle}>RANDOM VIDEO CHAT</Text>
            <Text style={styles.crushCallSub}>
              Spontaneous 1-on-1 video chat by language & vibe
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.accent} />
        </LinearGradient>
      </Pressable>

      {/* Interest-based Suggestions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Vibe & Interests</Text>
          <Pressable onPress={() => router.push('/(tabs)/profile')}>
            <Text style={styles.sectionLink}>Edit</Text>
          </Pressable>
        </View>
        {interests.length > 0 ? (
          <View style={styles.chipsWrap}>
            {interests.slice(0, 6).map((item) => (
              <Chip key={item} label={item} highlighted />
            ))}
          </View>
        ) : (
          <Text style={styles.mutedText}>
            Add interests in your profile to unlock tailored suggestions.
          </Text>
        )}
      </View>

      {/* Daily Recommendations */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Daily Recommendations</Text>
          <Pressable onPress={() => router.push('/(tabs)/discover')}>
            <Text style={styles.sectionLink}>See all</Text>
          </Pressable>
        </View>
        {loadingRecs ? (
          <GlassCard style={styles.recCard}>
            <Text style={styles.mutedText}>Loading recommendations...</Text>
          </GlassCard>
        ) : visibleRecommendations.length > 0 ? (
          <View style={styles.recList}>
            {visibleRecommendations.map((person) => (
              <Pressable
                key={person.id}
                onPress={() => router.push('/(tabs)/discover')}
              >
                <GlassCard style={styles.recCard}>
                  <View style={styles.recRow}>
                    {person.photos[0] ? (
                      <Image
                        source={{ uri: person.photos[0] }}
                        style={styles.recAvatar}
                      />
                    ) : (
                      <LinearGradient
                        colors={gradients.brand}
                        style={styles.recAvatarFallback}
                      >
                        <Text style={styles.avatarInitial}>
                          {person.displayName.slice(0, 1).toUpperCase()}
                        </Text>
                      </LinearGradient>
                    )}
                    <View style={styles.recInfo}>
                      <View style={styles.recNameRow}>
                        <Text style={styles.recName}>
                          {person.displayName}
                          {person.showAge && person.age ? `, ${person.age}` : ''}
                        </Text>
                        {person.isVerified && (
                          <Ionicons
                            name="shield-checkmark"
                            size={15}
                            color={colors.accent}
                          />
                        )}
                        {person.isAvailableNow && <View style={styles.onlineDot} />}
                      </View>
                      <Text style={styles.recMeta} numberOfLines={1}>
                        {person.city ? `${person.city} · ` : ''}
                        {person.commonInterests.length > 0
                          ? `${person.commonInterests.length} shared interests`
                          : person.languages.slice(0, 2).join(', ') || 'Verified member'}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.textMuted}
                    />
                  </View>
                </GlassCard>
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState
            icon="heart-outline"
            title={
              accessToken
                ? 'No new recommendations right now'
                : 'Sign in to see recommendations'
            }
            description={
              accessToken
                ? 'Check Discover to browse all verified profiles or update your preferences.'
                : 'Sign in with your verified account to see compatible adults near you.'
            }
            actionLabel={accessToken ? 'Open Discover' : 'Sign In'}
            onAction={() =>
              router.push(accessToken ? '/(tabs)/discover' : '/(auth)/login')
            }
          />
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Live Audio Rooms</Text>
        <EmptyState
          icon="radio-outline"
          title="Audio rooms launching in Phase 6"
          description="Explore Music, Movies, Relationships, and Casual community rooms in the Live tab."
          actionLabel="Explore Live"
          onAction={() => router.push('/(tabs)/live')}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Connections</Text>
        <EmptyState
          icon="chatbubble-ellipses-outline"
          title="No connections yet"
          description="Mutual likes and Random Video Chat connections will show up here for easy follow-up."
          actionLabel="Go to Chats"
          onAction={() => router.push('/(tabs)/chats')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.borderGlow,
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
    ...typography.h3,
    color: colors.textPrimary,
  },
  greetingSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  greetingName: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 61, 113, 0.14)',
    borderWidth: 1,
    borderColor: colors.borderGlow,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  premiumText: {
    ...typography.caption,
    color: colors.accent,
    fontWeight: '700',
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    gap: spacing.md,
    padding: spacing.xl,
  },
  heroEyebrow: {
    ...typography.micro,
    color: colors.accent,
  },
  heroTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  heroBody: {
    ...typography.body,
    color: colors.textSecondary,
  },
  crushCallBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderGlow,
  },
  crushCallIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crushCallText: {
    flex: 1,
    gap: 2,
  },
  crushCallTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    letterSpacing: 0.6,
  },
  crushCallSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  sectionLink: {
    ...typography.label,
    color: colors.accent,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mutedText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  recList: {
    gap: spacing.sm,
  },
  recCard: {
    padding: spacing.md,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  recAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  recAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recInfo: {
    flex: 1,
    gap: 2,
  },
  recNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  recName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  recMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
});
