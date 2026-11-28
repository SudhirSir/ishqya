import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { TextField } from '@/components/ui/TextField';
import { LIVE_ROOM_CATEGORIES } from '@/constants/options';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, radius, spacing, typography } from '@/theme';

export default function LiveScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const languages = useOnboardingStore((s) => s.languages);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [createVisible, setCreateVisible] = useState(false);
  const [roomTitle, setRoomTitle] = useState('');
  const [roomCategory, setRoomCategory] = useState('Music');

  const roomsQuery = useQuery({
    queryKey: ['rooms', selectedCategory, accessToken],
    queryFn: () => apiClient.listRooms(accessToken!, selectedCategory),
    enabled: Boolean(accessToken),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient.createRoom(accessToken!, {
        title: roomTitle.trim(),
        category: roomCategory,
        language: languages[0] ?? 'English',
      }),
    onSuccess: (res) => {
      setCreateVisible(false);
      setRoomTitle('');
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      router.push({ pathname: '/room/[roomId]', params: { roomId: res.room.id } });
    },
    onError: (err) => {
      Alert.alert('Could not create room', (err as Error).message);
    },
  });

  const rooms = roomsQuery.data?.items ?? [];

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Live & Video</Text>
        <Text style={styles.subtitle}>
          Spontaneous 1-on-1 video chat and public audio communities
        </Text>
      </View>

      {/* Random Video Chat Signature Card */}
      <GlassCard glow style={styles.crushCallCard}>
        <View style={styles.badgeRow}>
          <View style={styles.liveBadge}>
            <Ionicons name="videocam" size={14} color={colors.accent} />
            <Text style={styles.liveBadgeText}>RANDOM VIDEO CHAT</Text>
          </View>
          <Text style={styles.langHint}>
            {languages.slice(0, 2).join(' · ') || 'English'}
          </Text>
        </View>

        <Text style={styles.cardTitle}>Random Video Chat</Text>
        <Text style={styles.cardBody}>
          Match with an available adult who shares your language and vibe. Both
          users must accept before a LiveKit video chat room opens.
        </Text>

        <GradientButton
          title="Start Random Video Chat"
          onPress={() => router.push('/video-chat/index')}
          leftIcon={<Ionicons name="videocam" size={18} color={colors.textPrimary} />}
        />
      </GlassCard>

      {/* Public Audio Rooms */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Public Audio Rooms</Text>
          <Pressable
            onPress={() => {
              if (!accessToken) {
                Alert.alert('Sign In Required', 'Sign in with a verified account to host a room.');
                return;
              }
              setCreateVisible(true);
            }}
            style={styles.createPill}
          >
            <Ionicons name="add" size={16} color={colors.textPrimary} />
            <Text style={styles.createText}>Create Room</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesRow}
        >
          {LIVE_ROOM_CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              selected={selectedCategory === cat}
              onPress={() => setSelectedCategory(cat)}
            />
          ))}
        </ScrollView>

        {rooms.length > 0 ? (
          <View style={styles.roomsList}>
            {rooms.map((room) => (
              <Pressable
                key={room.id}
                onPress={async () => {
                  if (accessToken) {
                    await apiClient.joinRoom(accessToken, room.id).catch(() => {});
                  }
                  router.push({
                    pathname: '/room/[roomId]',
                    params: { roomId: room.id },
                  });
                }}
              >
                <GlassCard style={styles.roomCard}>
                  <View style={styles.roomTop}>
                    <Chip label={room.category} highlighted />
                    <Text style={styles.roomCount}>
                      {room.participantCount} listening
                    </Text>
                  </View>
                  <Text style={styles.roomTitle}>{room.title}</Text>
                  <Text style={styles.roomMeta}>
                    Hosted by {room.hostName} · {room.language}
                  </Text>
                </GlassCard>
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState
            icon="headset-outline"
            title={`No active ${selectedCategory === 'All' ? '' : `${selectedCategory} `}rooms yet`}
            description="Host a live audio community room or explore Random Video Chat above."
          />
        )}
      </View>

      <Modal
        visible={createVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <GlassCard glow style={styles.modalCard}>
            <Text style={styles.modalTitle}>Host Audio Room</Text>
            <TextField
              label="Room Title"
              placeholder="e.g. Late Night Indie & Chai"
              value={roomTitle}
              onChangeText={setRoomTitle}
            />
            <View style={styles.catGrid}>
              {LIVE_ROOM_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <Chip
                  key={c}
                  label={c}
                  selected={roomCategory === c}
                  onPress={() => setRoomCategory(c)}
                />
              ))}
            </View>
            <GradientButton
              title="Go Live"
              disabled={roomTitle.trim().length < 3 || createMutation.isPending}
              loading={createMutation.isPending}
              onPress={() => createMutation.mutate()}
            />
            <GradientButton
              title="Cancel"
              variant="ghost"
              onPress={() => setCreateVisible(false)}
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
    gap: 2,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  crushCallCard: {
    gap: spacing.md,
    padding: spacing.xl,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 61, 113, 0.16)',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderGlow,
  },
  liveBadgeText: {
    ...typography.micro,
    color: colors.accent,
  },
  langHint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  cardTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  cardBody: {
    ...typography.body,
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
  createPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  createText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  categoriesRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  roomsList: {
    gap: spacing.md,
  },
  roomCard: {
    gap: spacing.xs,
  },
  roomTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roomCount: {
    ...typography.caption,
    color: colors.success,
  },
  roomTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: 4,
  },
  roomMeta: {
    ...typography.caption,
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
    maxWidth: 380,
    gap: spacing.md,
    padding: spacing.xl,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
