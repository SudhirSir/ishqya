import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { io } from 'socket.io-client';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, radius, spacing, typography } from '@/theme';

const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? 'http://localhost:3000';

export default function ChatThreadScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { matchId, name, partnerId } = useLocalSearchParams<{
    matchId: string;
    name?: string;
    partnerId?: string;
  }>();

  const accessToken = useAuthStore((s) => s.accessToken);
  const myUserId = useAuthStore((s) => s.userId);

  const [draft, setDraft] = useState('');
  const [partnerTyping, setPartnerTyping] = useState(false);

  const messagesQuery = useQuery({
    queryKey: ['messages', matchId, accessToken],
    queryFn: () => apiClient.getMessages(accessToken!, matchId),
    enabled: Boolean(accessToken && matchId),
  });

  useEffect(() => {
    if (!accessToken || !matchId) return;

    apiClient.markMessagesRead(accessToken, matchId).catch(() => {});

    const socket = io(`${WS_URL}/chat`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      socket.emit('match:join', { matchId });
    });

    socket.on('message:new', () => {
      queryClient.invalidateQueries({ queryKey: ['messages', matchId] });
    });

    socket.on(
      'typing:update',
      (evt: { matchId: string; userId: string; isTyping: boolean }) => {
        if (evt.matchId === matchId && evt.userId !== myUserId) {
          setPartnerTyping(evt.isTyping);
        }
      }
    );

    return () => {
      socket.disconnect();
    };
  }, [accessToken, matchId, myUserId, queryClient]);

  const sendMutation = useMutation({
    mutationFn: (content: string) =>
      apiClient.sendMessage(accessToken!, matchId, { content }),
    onSuccess: () => {
      setDraft('');
      queryClient.invalidateQueries({ queryKey: ['messages', matchId] });
    },
    onError: (err) => {
      Alert.alert('Message failed', (err as Error).message);
    },
  });

  const handleSafetyMenu = () => {
    if (!accessToken || !matchId) return;
    Alert.alert('Connection & Safety', undefined, [
      {
        text: 'Unmatch',
        style: 'destructive',
        onPress: async () => {
          await apiClient.unmatch(accessToken, matchId);
          queryClient.invalidateQueries({ queryKey: ['matches'] });
          router.back();
        },
      },
      ...(partnerId
        ? [
            {
              text: 'Block User',
              style: 'destructive' as const,
              onPress: async () => {
                await apiClient.blockUser(accessToken, partnerId);
                queryClient.invalidateQueries({ queryKey: ['matches'] });
                router.back();
              },
            },
            {
              text: 'Report User',
              onPress: async () => {
                await apiClient.reportUser(
                  accessToken,
                  partnerId,
                  'harassment',
                  'Reported from chat thread'
                );
                Alert.alert('Report submitted', 'Our safety team will review this.');
              },
            },
          ]
        : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const messages = messagesQuery.data?.items ?? [];

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerName}>{name || 'Chat'}</Text>
          {partnerTyping && <Text style={styles.typingText}>typing...</Text>}
        </View>
        <Pressable onPress={handleSafetyMenu} style={styles.iconBtn}>
          <Ionicons name="ellipsis-vertical" size={20} color={colors.textPrimary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>
                Say hello! Keep conversations respectful and fun.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isMine = item.senderId === myUserId;
            return (
              <View
                style={[
                  styles.bubble,
                  isMine ? styles.bubbleMine : styles.bubbleTheirs,
                ]}
              >
                <Text style={styles.bubbleText}>{item.content}</Text>
              </View>
            );
          }}
        />

        <View style={styles.composer}>
          <Pressable
            accessibilityLabel="Suggest AI Icebreaker"
            onPress={async () => {
              if (!accessToken) return;
              try {
                const res = await apiClient.getIcebreakers(accessToken, {
                  partnerName: name,
                });
                if (res.suggestions[0]) setDraft(res.suggestions[0]);
              } catch {
                // Ignore if offline
              }
            }}
            style={styles.aiBtn}
          >
            <Ionicons name="sparkles" size={18} color={colors.accent} />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <Pressable
            disabled={!draft.trim() || sendMutation.isPending}
            onPress={() => sendMutation.mutate(draft.trim())}
            style={[
              styles.sendBtn,
              (!draft.trim() || sendMutation.isPending) && styles.sendDisabled,
            ]}
          >
            <Ionicons name="send" size={18} color={colors.textPrimary} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerName: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  typingText: {
    ...typography.micro,
    color: colors.accent,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.sm,
    flexGrow: 1,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.section,
  },
  emptyText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
  },
  bubbleTheirs: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    ...typography.body,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.45,
  },
});
