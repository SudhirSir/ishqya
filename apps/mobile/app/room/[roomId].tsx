import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { io, Socket } from 'socket.io-client';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { Chip } from '@/components/ui/Chip';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, radius, spacing, typography } from '@/theme';

const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? 'http://localhost:3000';

interface ChatMsg {
  id: string;
  senderName: string;
  text: string;
}

export default function AudioRoomScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const accessToken = useAuthStore((s) => s.accessToken);
  const myUserId = useAuthStore((s) => s.userId);
  const myName = useOnboardingStore((s) => s.displayName) || 'Member';

  const [handRaised, setHandRaised] = useState(false);
  const [chatText, setChatText] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const socketRef = useRef<Socket | null>(null);

  const roomQuery = useQuery({
    queryKey: ['room', roomId, accessToken],
    queryFn: () => apiClient.getRoomDetails(accessToken!, roomId),
    enabled: Boolean(accessToken && roomId),
  });

  useEffect(() => {
    if (!accessToken || !roomId) return;
    const socket = io(`${WS_URL}/rooms`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      socket.emit('room:join', { roomId });
    });

    socket.on('room:updated', () => {
      queryClient.invalidateQueries({ queryKey: ['room', roomId] });
    });

    socket.on('room:ended', () => {
      Alert.alert('Room Ended', 'The host has ended this audio room.');
      router.back();
    });

    socket.on('room:chat-message', (msg: ChatMsg) => {
      setChatMessages((prev) => [...prev.slice(-30), msg]);
    });

    socketRef.current = socket;
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken, queryClient, roomId, router]);

  const room = roomQuery.data;
  const members = room?.members ?? [];
  const isHost = room?.hostId === myUserId;

  const speakers = members.filter((m) => m.role !== 'LISTENER');
  const listeners = members.filter((m) => m.role === 'LISTENER');

  const handleLeave = async () => {
    if (accessToken && roomId) {
      if (isHost) {
        await apiClient.endRoom(accessToken, roomId).catch(() => {});
      } else {
        await apiClient.leaveRoom(accessToken, roomId).catch(() => {});
      }
    }
    router.back();
  };

  const handleRaiseHand = async () => {
    if (!accessToken || !roomId) return;
    const next = !handRaised;
    setHandRaised(next);
    await apiClient.raiseHand(accessToken, roomId, next).catch(() => {});
  };

  const handleSendChat = () => {
    if (!chatText.trim() || !socketRef.current) return;
    socketRef.current.emit('room:chat', {
      roomId,
      senderName: myName,
      text: chatText.trim(),
    });
    setChatText('');
  };

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-down" size={22} color={colors.textPrimary} />
        </Pressable>
        <Chip label={room?.category ?? 'Audio Room'} highlighted />
        <Pressable onPress={handleLeave} style={styles.leavePill}>
          <Text style={styles.leaveText}>{isHost ? 'End' : 'Leave'}</Text>
        </Pressable>
      </View>

      <View style={styles.header}>
        <Text style={styles.title}>{room?.title ?? 'Live Audio Room'}</Text>
        <Text style={styles.sub}>
          {room?.language ?? 'English'} · {members.length} participants
        </Text>
      </View>

      <GlassCard style={styles.stageCard}>
        <Text style={styles.sectionLabel}>STAGE (HOST & SPEAKERS)</Text>
        <View style={styles.membersGrid}>
          {speakers.map((m) => (
            <View key={m.id} style={styles.memberTile}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {m.displayName.slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.memberName} numberOfLines={1}>
                {m.displayName}
              </Text>
              <Text style={styles.roleTag}>{m.role}</Text>
            </View>
          ))}
        </View>
      </GlassCard>

      <GlassCard style={styles.stageCard}>
        <Text style={styles.sectionLabel}>LISTENERS ({listeners.length})</Text>
        <View style={styles.membersGrid}>
          {listeners.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => {
                if (isHost && accessToken && roomId) {
                  apiClient
                    .setRoomMemberRole(accessToken, roomId, m.userId, 'SPEAKER')
                    .then(() =>
                      queryClient.invalidateQueries({ queryKey: ['room', roomId] })
                    );
                }
              }}
              style={styles.memberTile}
            >
              <View style={[styles.avatar, styles.listenerAvatar]}>
                <Text style={styles.avatarText}>
                  {m.displayName.slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.memberName} numberOfLines={1}>
                {m.displayName} {m.handRaised ? '✋' : ''}
              </Text>
            </Pressable>
          ))}
        </View>
      </GlassCard>

      {/* In-Room Chat */}
      <GlassCard style={styles.chatCard}>
        <Text style={styles.sectionLabel}>ROOM CHAT</Text>
        {chatMessages.map((msg) => (
          <Text key={msg.id} style={styles.chatLine}>
            <Text style={styles.chatSender}>{msg.senderName}: </Text>
            {msg.text}
          </Text>
        ))}
        <View style={styles.chatComposer}>
          <TextInput
            value={chatText}
            onChangeText={setChatText}
            placeholder="Say something to the room..."
            placeholderTextColor={colors.textMuted}
            style={styles.chatInput}
          />
          <Pressable onPress={handleSendChat} style={styles.sendBtn}>
            <Ionicons name="send" size={16} color={colors.textPrimary} />
          </Pressable>
        </View>
      </GlassCard>

      {!isHost && (
        <Pressable
          onPress={handleRaiseHand}
          style={[styles.handBtn, handRaised && styles.handBtnActive]}
        >
          <Ionicons name="hand-left" size={20} color={colors.textPrimary} />
          <Text style={styles.handText}>
            {handRaised ? 'Lower Hand' : 'Raise Hand to Speak'}
          </Text>
        </Pressable>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leavePill: {
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: colors.danger,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  leaveText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '700',
  },
  header: {
    gap: 2,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  sub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  stageCard: {
    gap: spacing.md,
  },
  sectionLabel: {
    ...typography.micro,
    color: colors.textMuted,
  },
  membersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  memberTile: {
    width: 72,
    alignItems: 'center',
    gap: 4,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listenerAvatar: {
    backgroundColor: colors.surfaceSecondary,
  },
  avatarText: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  memberName: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  roleTag: {
    ...typography.micro,
    color: colors.accent,
  },
  chatCard: {
    gap: spacing.sm,
  },
  chatLine: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  chatSender: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  chatComposer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
    ...typography.caption,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  handBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  handText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
});
