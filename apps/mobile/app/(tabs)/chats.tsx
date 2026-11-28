import React, { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { TextField } from '@/components/ui/TextField';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, gradients, radius, spacing, typography } from '@/theme';

export default function ChatsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [tab, setTab] = useState<'messages' | 'requests'>('messages');
  const [query, setQuery] = useState('');

  const matchesQuery = useQuery({
    queryKey: ['matches', accessToken],
    queryFn: () => apiClient.getMatches(accessToken!),
    enabled: Boolean(accessToken),
  });

  const requestsQuery = useQuery({
    queryKey: ['message-requests', accessToken],
    queryFn: () => apiClient.getMessageRequests(accessToken!),
    enabled: Boolean(accessToken),
  });

  const respondMutation = useMutation({
    mutationFn: ({
      requestId,
      action,
    }: {
      requestId: string;
      action: 'accept' | 'decline';
    }) => apiClient.respondMessageRequest(accessToken!, requestId, action),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['message-requests'] });
      queryClient.invalidateQueries({ queryKey: ['matches'] });
      if (res.matchId) {
        setTab('messages');
      }
    },
  });

  const filteredMatches = useMemo(() => {
    const list = matchesQuery.data?.items ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) =>
      m.partner.displayName.toLowerCase().includes(q)
    );
  }, [matchesQuery.data?.items, query]);

  const requests = requestsQuery.data?.items ?? [];

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Chats</Text>
        <Text style={styles.subtitle}>Private conversations & message requests</Text>
      </View>

      <View style={styles.segmented}>
        <Pressable
          onPress={() => setTab('messages')}
          style={[styles.segment, tab === 'messages' && styles.segmentActive]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'messages' && styles.segmentTextActive,
            ]}
          >
            Matches {filteredMatches.length > 0 ? `(${filteredMatches.length})` : ''}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('requests')}
          style={[styles.segment, tab === 'requests' && styles.segmentActive]}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'requests' && styles.segmentTextActive,
            ]}
          >
            Requests {requests.length > 0 ? `(${requests.length})` : ''}
          </Text>
        </Pressable>
      </View>

      <TextField
        placeholder="Search conversations..."
        value={query}
        onChangeText={setQuery}
        prefix={<Ionicons name="search-outline" size={18} color={colors.textMuted} />}
      />

      {tab === 'messages' ? (
        filteredMatches.length > 0 ? (
          <View style={styles.matchList}>
            {filteredMatches.map((item) => (
              <Pressable
                key={item.matchId}
                onPress={() =>
                  router.push({
                    pathname: '/chat/[matchId]',
                    params: {
                      matchId: item.matchId,
                      name: item.partner.displayName,
                      partnerId: item.partner.userId,
                    },
                  })
                }
                style={styles.matchRow}
              >
                <View style={styles.avatarWrap}>
                  {item.partner.photoUrl ? (
                    <Image
                      source={{ uri: item.partner.photoUrl }}
                      style={styles.avatar}
                    />
                  ) : (
                    <LinearGradient colors={gradients.brand} style={styles.avatarFallback}>
                      <Text style={styles.avatarInitial}>
                        {item.partner.displayName.slice(0, 1).toUpperCase()}
                      </Text>
                    </LinearGradient>
                  )}
                </View>
                <View style={styles.matchText}>
                  <View style={styles.matchNameRow}>
                    <Text style={styles.matchName}>{item.partner.displayName}</Text>
                    {item.partner.isVerified && (
                      <Ionicons
                        name="checkmark-circle"
                        size={15}
                        color={colors.accent}
                      />
                    )}
                  </View>
                  <Text style={styles.matchSub}>Tap to open conversation</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        ) : (
          <EmptyState
            icon="chatbubbles-outline"
            title="No matches yet"
            description="When you and someone else mutually like each other or connect after a Random Video Chat, your private chat will appear here."
            actionLabel="Explore Discover"
            onAction={() => router.push('/(tabs)/discover')}
          />
        )
      ) : requests.length > 0 ? (
        <View style={styles.matchList}>
          {requests.map((req) => (
            <View key={req.id} style={styles.requestCard}>
              <Text style={styles.matchName}>{req.fromUser.displayName}</Text>
              <Text style={styles.matchSub}>{req.introText}</Text>
              <View style={styles.requestActions}>
                <Pressable
                  onPress={() =>
                    respondMutation.mutate({ requestId: req.id, action: 'decline' })
                  }
                  style={styles.declineBtn}
                >
                  <Text style={styles.declineText}>Decline</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    respondMutation.mutate({ requestId: req.id, action: 'accept' })
                  }
                  style={styles.acceptBtn}
                >
                  <Text style={styles.acceptText}>Accept</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          icon="mail-unread-outline"
          title="No message requests"
          description="Intro requests from compatible members appear here only when enabled in your privacy settings."
        />
      )}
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
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: colors.surfaceElevated,
  },
  segmentText: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  segmentTextActive: {
    color: colors.textPrimary,
  },
  matchList: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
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
  matchText: {
    flex: 1,
    gap: 2,
  },
  matchNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  matchName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  matchSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  requestCard: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  requestActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  declineBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
  },
  declineText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  acceptBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  acceptText: {
    ...typography.label,
    color: colors.textPrimary,
  },
});
