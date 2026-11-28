import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { calculateAgeFromBirthYear } from '@/constants/options';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { ProfileCardData } from '@/types/profile';
import { colors, spacing, typography } from '@/theme';

const FILTERS = [
  { key: 'all', label: 'For You' },
  { key: 'shared_interests', label: 'Shared Interests' },
  { key: 'languages', label: 'Languages' },
  { key: 'available_now', label: 'Available Now' },
] as const;

type FilterKey = (typeof FILTERS)[number]['key'];

export default function DiscoverScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const onboarding = useOnboardingStore();

  const [selectedFilter, setSelectedFilter] = useState<FilterKey>('all');
  const [previewSelfCard, setPreviewSelfCard] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [matchedPartner, setMatchedPartner] = useState<ProfileCardData | null>(null);

  const feedQuery = useQuery({
    queryKey: ['discovery-feed', selectedFilter, accessToken],
    queryFn: () => apiClient.getDiscoveryFeed(accessToken!, selectedFilter),
    enabled: Boolean(accessToken),
  });

  const likeMutation = useMutation({
    mutationFn: ({
      target,
      isSuperLike,
    }: {
      target: ProfileCardData;
      isSuperLike: boolean;
    }) => apiClient.likeUser(accessToken!, target.id, isSuperLike),
    onSuccess: (res, { target }) => {
      setDismissedIds((prev) => [...prev, target.id]);
      if (res.matched) {
        setMatchedPartner(target);
        queryClient.invalidateQueries({ queryKey: ['matches'] });
      }
    },
    onError: (err) => {
      Alert.alert('Could not send like', (err as Error).message);
    },
  });

  const passMutation = useMutation({
    mutationFn: (targetId: string) => apiClient.passUser(accessToken!, targetId),
    onSuccess: (_res, targetId) => {
      setDismissedIds((prev) => [...prev, targetId]);
    },
  });

  const visibleCandidates = useMemo(() => {
    const items = feedQuery.data?.items ?? [];
    return items.filter((item) => !dismissedIds.includes(item.id));
  }, [dismissedIds, feedQuery.data?.items]);

  const currentCandidate = visibleCandidates[0];

  const selfProfileCard: ProfileCardData = useMemo(
    () => ({
      id: 'self-preview',
      displayName: onboarding.displayName.trim() || 'Your Name',
      username: onboarding.username || 'you',
      age: calculateAgeFromBirthYear(onboarding.birthYear) ?? undefined,
      showAge: onboarding.privacy.showAge,
      bio:
        onboarding.bio.trim() ||
        'Your bio will appear here once you add one in Profile.',
      photos: onboarding.photos,
      interests: onboarding.interests,
      commonInterests: onboarding.interests.slice(0, 2),
      languages: onboarding.languages,
      city: onboarding.city.trim() || undefined,
      approximateDistanceKm: onboarding.privacy.showApproximateDistance
        ? 5
        : undefined,
      isVerified: false,
      isAvailableNow: onboarding.privacy.showOnlineStatus,
    }),
    [onboarding]
  );

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Discover</Text>
          <Text style={styles.subtitle}>Intentional matches & mutual chemistry</Text>
        </View>
        <Pressable
          accessibilityLabel="Refresh discovery"
          onPress={() => {
            setDismissedIds([]);
            feedQuery.refetch();
          }}
          style={styles.filterBtn}
        >
          <Ionicons name="refresh-outline" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.filtersRow}>
        {FILTERS.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            selected={selectedFilter === f.key}
            onPress={() => setSelectedFilter(f.key)}
          />
        ))}
      </View>

      {feedQuery.isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Finding compatible adults...</Text>
        </View>
      ) : currentCandidate ? (
        <ProfileCard
          profile={currentCandidate}
          onPass={(id) => passMutation.mutate(id)}
          onSuperLike={() =>
            likeMutation.mutate({ target: currentCandidate, isSuperLike: true })
          }
          onLike={() =>
            likeMutation.mutate({ target: currentCandidate, isSuperLike: false })
          }
          onSafetyAction={() =>
            Alert.alert('Safety Options', 'Report and Block tools are available in Phase 7.')
          }
        />
      ) : previewSelfCard ? (
        <View style={styles.previewWrap}>
          <View style={styles.previewBanner}>
            <Text style={styles.previewLabel}>Previewing your own ProfileCard</Text>
            <Pressable onPress={() => setPreviewSelfCard(false)}>
              <Text style={styles.previewClose}>Close</Text>
            </Pressable>
          </View>
          <ProfileCard
            profile={selfProfileCard}
            onPass={() => Alert.alert('Card Preview', 'Pass action triggered.')}
            onSuperLike={() => Alert.alert('Card Preview', 'Super Like action triggered.')}
            onLike={() => Alert.alert('Card Preview', 'Like action triggered.')}
            onSafetyAction={() =>
              Alert.alert('Safety Menu', 'Report and Block actions live here.')
            }
          />
        </View>
      ) : (
        <EmptyState
          icon="sparkles-outline"
          title={
            accessToken
              ? 'No new profiles right now'
              : 'Connect to backend to discover real members'
          }
          description="ISHQYA never populates discovery with fake profiles. Verified members matching your preferences appear here automatically."
          actionLabel="Preview Your Profile Card"
          onAction={() => setPreviewSelfCard(true)}
        />
      )}

      {/* Mutual Match Celebration Modal */}
      <Modal
        visible={Boolean(matchedPartner)}
        transparent
        animationType="fade"
        onRequestClose={() => setMatchedPartner(null)}
      >
        <View style={styles.modalBackdrop}>
          <GlassCard glow style={styles.modalCard}>
            <View style={styles.matchIconCircle}>
              <Ionicons name="heart" size={34} color={colors.textPrimary} />
            </View>
            <Text style={styles.matchTitle}>It&apos;s a Match!</Text>
            <Text style={styles.matchSub}>
              You and {matchedPartner?.displayName} both expressed interest.
            </Text>
            <GradientButton
              title="Send a Message"
              onPress={() => {
                setMatchedPartner(null);
                router.push('/(tabs)/chats');
              }}
            />
            <GradientButton
              title="Keep Discovering"
              variant="ghost"
              onPress={() => setMatchedPartner(null)}
            />
          </GlassCard>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  loadingWrap: {
    paddingVertical: spacing.section,
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  previewWrap: {
    gap: spacing.md,
  },
  previewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  previewLabel: {
    ...typography.label,
    color: colors.accent,
  },
  previewClose: {
    ...typography.label,
    color: colors.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(13, 11, 18, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xxl,
  },
  matchIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  matchSub: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});
