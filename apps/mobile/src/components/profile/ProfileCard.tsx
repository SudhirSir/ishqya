import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, gradients, radius, shadows, spacing, typography } from '@/theme';
import { ProfileCardData } from '@/types/profile';
import { Chip } from '@/components/ui/Chip';

interface ProfileCardProps {
  profile: ProfileCardData;
  onPass?: (id: string) => void;
  onLike?: (id: string) => void;
  onSuperLike?: (id: string) => void;
  onViewProfile?: (id: string) => void;
  onSafetyAction?: (id: string) => void;
  compact?: boolean;
  style?: ViewStyle;
}

export function ProfileCard({
  profile,
  onPass,
  onLike,
  onSuperLike,
  onViewProfile,
  onSafetyAction,
  compact = false,
  style,
}: ProfileCardProps) {
  const mainPhoto = profile.photos[0];
  const commonSet = new Set(profile.commonInterests ?? []);
  const displayTitle =
    profile.showAge && profile.age
      ? `${profile.displayName}, ${profile.age}`
      : profile.displayName;

  return (
    <View style={[styles.card, shadows.elevated, style]}>
      {/* Hero Photo / Monogram Fallback */}
      <Pressable
        onPress={() => onViewProfile?.(profile.id)}
        style={[styles.mediaContainer, compact && styles.mediaCompact]}
      >
        {mainPhoto ? (
          <Image source={{ uri: mainPhoto }} style={styles.photo} resizeMode="cover" />
        ) : (
          <LinearGradient
            colors={gradients.softGlow}
            style={styles.photoFallback}
          >
            <View style={styles.monogramCircle}>
              <Text style={styles.monogramText}>
                {profile.displayName.slice(0, 1).toUpperCase() || 'C'}
              </Text>
            </View>
          </LinearGradient>
        )}

        <LinearGradient
          colors={gradients.cardOverlay}
          style={StyleSheet.absoluteFill}
        />

        {/* Top badges */}
        <View style={styles.topRow}>
          <View style={styles.topLeftBadges}>
            {profile.isAvailableNow && (
              <View style={styles.onlinePill}>
                <View style={styles.onlineDot} />
                <Text style={styles.onlineText}>Available</Text>
              </View>
            )}
            {profile.approximateDistanceKm !== undefined && (
              <View style={styles.distancePill}>
                <Ionicons name="location-outline" size={12} color={colors.textPrimary} />
                <Text style={styles.distanceText}>
                  ~{profile.approximateDistanceKm} km
                </Text>
              </View>
            )}
          </View>

          {onSafetyAction && (
            <Pressable
              accessibilityLabel="Report or block user"
              onPress={() => onSafetyAction(profile.id)}
              style={styles.menuButton}
            >
              <Ionicons name="ellipsis-horizontal" size={18} color={colors.textPrimary} />
            </Pressable>
          )}
        </View>

        {/* Bottom identity overlay */}
        <View style={styles.identityOverlay}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {displayTitle}
            </Text>
            {profile.isVerified && (
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={colors.accent}
                accessibilityLabel="Verified profile"
              />
            )}
          </View>

          {profile.city && (
            <Text style={styles.city}>{profile.city}</Text>
          )}
        </View>
      </Pressable>

      {/* Details section */}
      <View style={styles.body}>
        {profile.bio ? (
          <Text style={styles.bio} numberOfLines={compact ? 2 : 3}>
            {profile.bio}
          </Text>
        ) : null}

        {profile.languages.length > 0 && (
          <View style={styles.metaRow}>
            <Ionicons name="chatbubbles-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.metaText}>{profile.languages.join(' · ')}</Text>
          </View>
        )}

        {profile.interests.length > 0 && (
          <View style={styles.chipsRow}>
            {profile.interests.slice(0, compact ? 4 : 6).map((interest) => (
              <Chip
                key={interest}
                label={interest}
                highlighted={commonSet.has(interest)}
              />
            ))}
          </View>
        )}

        {/* Action Bar */}
        {(onPass || onLike || onSuperLike) && (
          <View style={styles.actionsRow}>
            {onPass && (
              <Pressable
                testID="profile-card-pass"
                accessibilityLabel="Pass"
                onPress={() => onPass(profile.id)}
                style={[styles.actionBtn, styles.passBtn]}
              >
                <Ionicons name="close" size={26} color={colors.textSecondary} />
              </Pressable>
            )}

            {onSuperLike && (
              <Pressable
                testID="profile-card-superlike"
                accessibilityLabel="Super Like"
                onPress={() => onSuperLike(profile.id)}
                style={[styles.actionBtn, styles.superBtn]}
              >
                <Ionicons name="sparkles" size={22} color={colors.secondary} />
              </Pressable>
            )}

            {onLike && (
              <Pressable
                testID="profile-card-like"
                accessibilityLabel="Like"
                onPress={() => onLike(profile.id)}
                style={[styles.actionBtn, styles.likeBtn]}
              >
                <LinearGradient
                  colors={gradients.brand}
                  style={styles.likeGradient}
                >
                  <Ionicons name="heart" size={26} color={colors.textPrimary} />
                </LinearGradient>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
  },
  mediaContainer: {
    height: 360,
    width: '100%',
    position: 'relative',
    backgroundColor: colors.surfaceSecondary,
  },
  mediaCompact: {
    height: 240,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.borderGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    ...typography.display,
    color: colors.accent,
  },
  topRow: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeftBadges: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(13, 11, 18, 0.72)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.45)',
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  onlineText: {
    ...typography.micro,
    color: colors.textPrimary,
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(13, 11, 18, 0.72)',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  distanceText: {
    ...typography.micro,
    color: colors.textPrimary,
  },
  menuButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(13, 11, 18, 0.68)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityOverlay: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.lg,
    right: spacing.lg,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  city: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  bio: {
    ...typography.body,
    color: colors.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingTop: spacing.xs,
  },
  actionBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passBtn: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  superBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: 'rgba(192, 38, 211, 0.45)',
  },
  likeBtn: {
    overflow: 'hidden',
  },
  likeGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
