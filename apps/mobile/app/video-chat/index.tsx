import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { io } from 'socket.io-client';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { Chip } from '@/components/ui/Chip';
import { LANGUAGE_OPTIONS } from '@/constants/options';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, radius, spacing, typography } from '@/theme';

const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? 'http://localhost:3000';

type VideoStage = 'ready' | 'searching' | 'invited' | 'active' | 'ended';

export default function RandomVideoChatScreen() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const myLanguages = useOnboardingStore((s) => s.languages);

  const [stage, setStage] = useState<VideoStage>('ready');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    myLanguages.length > 0 ? myLanguages : ['English']
  );

  const toggleLanguage = (lang: string) => {
    setSelectedLanguages((prev) => {
      if (prev.includes(lang)) {
        return prev.length > 1 ? prev.filter((item) => item !== lang) : prev;
      }
      return [...prev, lang];
    });
  };
  const [callId, setCallId] = useState<string | null>(null);
  const [partner, setPartner] = useState<{
    userId: string;
    displayName: string;
  } | null>(null);
  const [roomSession, setRoomSession] = useState<{
    roomName: string;
    livekitUrl: string;
    token: string;
  } | null>(null);

  const [seconds, setSeconds] = useState(0);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [mediaStatus, setMediaStatus] = useState<string>('Connecting media...');

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const livekitRoomRef = useRef<{
    disconnect: () => void;
    localParticipant: {
      setMicrophoneEnabled: (enabled: boolean) => Promise<unknown>;
      setCameraEnabled: (enabled: boolean) => Promise<unknown>;
    };
  } | null>(null);

  const pulse = useSharedValue(1);

  useEffect(() => {
    if (stage === 'searching') {
      pulse.set(
        withRepeat(
          withSequence(
            withTiming(1.25, { duration: 900 }),
            withTiming(1, { duration: 900 })
          ),
          -1,
          false
        )
      );
    } else {
      pulse.set(1);
    }
  }, [pulse, stage]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  useEffect(() => {
    if (stage !== 'active' || !roomSession || Platform.OS !== 'web') return;

    let cancelled = false;
    const attachedAudioEls: HTMLMediaElement[] = [];

    (async () => {
      try {
        const { Room, RoomEvent, Track } = await import('livekit-client');
        if (cancelled) return;

        const room = new Room();
        livekitRoomRef.current = room;

        room.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === Track.Kind.Video && remoteVideoRef.current) {
            track.attach(remoteVideoRef.current);
            setMediaStatus('Live');
          } else if (track.kind === Track.Kind.Audio) {
            const audioEl = track.attach();
            audioEl.style.display = 'none';
            document.body.appendChild(audioEl);
            attachedAudioEls.push(audioEl);
          }
        });

        room.on(RoomEvent.LocalTrackPublished, (pub) => {
          if (pub.track?.kind === Track.Kind.Video && localVideoRef.current) {
            pub.track.attach(localVideoRef.current);
          }
        });

        await room.connect(roomSession.livekitUrl, roomSession.token);
        if (cancelled) {
          room.disconnect();
          return;
        }
        setMediaStatus('Connected — waiting for partner camera...');

        await room.localParticipant.setCameraEnabled(true);
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch (err) {
        if (!cancelled) {
          setMediaStatus(`Media error: ${(err as Error).message}`);
        }
      }
    })();

    return () => {
      cancelled = true;
      livekitRoomRef.current?.disconnect();
      livekitRoomRef.current = null;
      attachedAudioEls.forEach((el) => el.remove());
    };
  }, [roomSession, stage]);

  useEffect(() => {
    livekitRoomRef.current?.localParticipant
      .setMicrophoneEnabled(!muted)
      .catch(() => {});
  }, [muted]);

  useEffect(() => {
    livekitRoomRef.current?.localParticipant
      .setCameraEnabled(!cameraOff)
      .catch(() => {});
  }, [cameraOff]);

  useEffect(() => {
    if (stage !== 'active') return;
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(interval);
      setSeconds(0);
    };
  }, [stage]);

  useEffect(() => {
    if (!accessToken) return;
    const socket = io(`${WS_URL}/video-chat`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on(
      'video:match-found',
      (evt: {
        callId: string;
        partner: { userId: string; displayName: string };
      }) => {
        setCallId(evt.callId);
        setPartner(evt.partner);
        setStage('invited');
      }
    );

    socket.on(
      'video:session-ready',
      (evt: { roomName: string; livekitUrl: string; token: string }) => {
        setRoomSession(evt);
        setStage('active');
      }
    );

    socket.on('video:cancelled', () => {
      setCallId(null);
      setPartner(null);
      setStage('ready');
      Alert.alert('Session skipped', 'Your partner skipped. Try again!');
    });

    socket.on('video:ended', () => {
      setStage('ended');
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  useEffect(() => {
    if (stage !== 'searching' || !accessToken) return;
    const poll = setInterval(() => {
      apiClient
        .joinVideoQueue(accessToken, selectedLanguages)
        .then((res) => {
          if (res.status === 'INVITED' && res.callId && res.partner) {
            setCallId(res.callId);
            setPartner(res.partner);
            setStage('invited');
          }
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(poll);
  }, [accessToken, selectedLanguages, stage]);

  const handleFindMatch = async () => {
    setQueueError(null);
    if (!accessToken) {
      setQueueError(
        'Please sign in with a verified 18+ account to start matching.'
      );
      return;
    }
    setStage('searching');
    try {
      const res = await apiClient.joinVideoQueue(accessToken, selectedLanguages);
      if (res.status === 'INVITED' && res.callId && res.partner) {
        setCallId(res.callId);
        setPartner(res.partner);
        setStage('invited');
      }
    } catch (err) {
      setStage('ready');
      setQueueError((err as Error).message);
    }
  };

  const handleCancelSearch = async () => {
    if (accessToken) {
      await apiClient.leaveVideoQueue(accessToken, selectedLanguages).catch(() => {});
    }
    setStage('ready');
  };

  const handleRespond = async (action: 'accept' | 'decline') => {
    if (!accessToken || !callId) return;
    try {
      const res = await apiClient.respondVideoInvite(accessToken, callId, action);
      if (action === 'decline' || res.status === 'CANCELLED') {
        setStage('ready');
        setCallId(null);
        setPartner(null);
      } else if (res.status === 'ACTIVE' && res.token && res.roomName && res.livekitUrl) {
        setRoomSession({
          roomName: res.roomName,
          livekitUrl: res.livekitUrl,
          token: res.token,
        });
        setStage('active');
      }
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  const handleEndSession = async () => {
    if (accessToken && callId) {
      await apiClient.endVideoSession(accessToken, callId).catch(() => {});
    }
    setStage('ended');
  };

  const handleConnect = async (wantsMatch: boolean) => {
    if (!wantsMatch) {
      setCallId(null);
      setPartner(null);
      setRoomSession(null);
      setStage('ready');
      return;
    }
    if (accessToken && callId) {
      const res = await apiClient
        .connectAfterVideo(accessToken, callId, true)
        .catch(() => ({ matched: false }));
      if (res.matched) {
        Alert.alert("It's a Match!", 'You can now chat privately in Chats.');
        router.replace('/(tabs)/chats');
        return;
      }
      Alert.alert(
        'Interest Sent',
        'If your partner also chooses to connect, you will be matched!'
      );
    }
    setStage('ready');
  };

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityLabel="Close Random Video Chat"
        >
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.topTitle}>Random Video Chat</Text>
        <View style={styles.backPlaceholder} />
      </View>

      {stage === 'ready' && (
        <View style={styles.stageWrap}>
          <GlassCard glow style={styles.heroCard}>
            <View style={styles.iconCircle}>
              <Ionicons name="videocam" size={32} color={colors.accent} />
            </View>
            <Text style={styles.stageTitle}>Meet someone live</Text>
            <Text style={styles.stageSub}>
              Select one or more preferred languages. Both users must accept
              before LiveKit video connects.
            </Text>

            <View style={styles.langWrap}>
              {LANGUAGE_OPTIONS.slice(0, 8).map((lang) => (
                <Chip
                  key={lang}
                  label={lang}
                  selected={selectedLanguages.includes(lang)}
                  onPress={() => toggleLanguage(lang)}
                />
              ))}
            </View>
          </GlassCard>

          {queueError && (
            <GlassCard style={{ borderColor: colors.danger, gap: spacing.sm }}>
              <Text style={{ ...typography.caption, color: colors.danger }}>
                {queueError}
              </Text>
              {(!accessToken || queueError.toLowerCase().includes('unauthorized')) && (
                <GradientButton
                  title="Sign In to Continue"
                  variant="secondary"
                  onPress={() => router.push('/(auth)/login')}
                />
              )}
            </GlassCard>
          )}

          <GradientButton
            title="Find Match"
            onPress={handleFindMatch}
            leftIcon={<Ionicons name="sparkles" size={18} color={colors.textPrimary} />}
          />
        </View>
      )}

      {stage === 'searching' && (
        <View style={styles.centerStage}>
          <Animated.View style={[styles.radarRing, pulseStyle]}>
            <View style={styles.iconCircle}>
              <Ionicons name="videocam" size={34} color={colors.textPrimary} />
            </View>
          </Animated.View>
          <Text style={styles.stageTitle}>Finding a compatible adult...</Text>
          <Text style={styles.stageSub}>
            Languages: {selectedLanguages.join(', ')}
          </Text>
          <GradientButton
            title="Cancel Search"
            variant="secondary"
            onPress={handleCancelSearch}
          />
        </View>
      )}

      {stage === 'invited' && (
        <GlassCard glow style={styles.inviteCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="person" size={34} color={colors.accent} />
          </View>
          <Text style={styles.stageTitle}>Match Found!</Text>
          <Text style={styles.stageSub}>
            {partner?.displayName ?? 'ISHQYA Member'} wants to start a Random Video Chat.
          </Text>
          <View style={styles.inviteActions}>
            <GradientButton
              title="Skip"
              variant="secondary"
              onPress={() => handleRespond('decline')}
              style={styles.flexBtn}
            />
            <GradientButton
              title="Accept"
              onPress={() => handleRespond('accept')}
              style={styles.flexBtn}
            />
          </View>
        </GlassCard>
      )}

      {stage === 'active' && (
        <View style={styles.stageWrap}>
          <GlassCard glow style={styles.videoStage}>
            <View style={styles.timerPill}>
              <View style={styles.liveDot} />
              <Text style={styles.timerText}>{formatTimer(seconds)}</Text>
            </View>
            <Text style={styles.partnerName}>
              {partner?.displayName ?? 'Connected Partner'}
            </Text>
            <Text style={styles.stageSub}>
              LiveKit Room: {roomSession?.roomName ?? 'ishqya-vc'}
            </Text>
            {Platform.OS === 'web' ? (
              <View style={styles.webVideoContainer}>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  style={{
                    width: '100%',
                    height: 280,
                    borderRadius: 16,
                    backgroundColor: '#0D0B12',
                    objectFit: 'cover',
                  }}
                />
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    position: 'absolute',
                    right: 12,
                    bottom: 12,
                    width: 96,
                    height: 128,
                    borderRadius: 12,
                    border: '2px solid rgba(255, 61, 113, 0.7)',
                    backgroundColor: '#191520',
                    objectFit: 'cover',
                  }}
                />
                <Text style={styles.nativeNote}>{mediaStatus}</Text>
              </View>
            ) : (
              <Text style={styles.nativeNote}>
                Native camera/WebRTC tracks attach via @livekit/react-native in an
                EAS Development Build.
              </Text>
            )}
          </GlassCard>

          <View style={styles.controlsRow}>
            <Pressable
              onPress={() => setMuted((m) => !m)}
              style={[styles.ctrlBtn, muted && styles.ctrlActive]}
            >
              <Ionicons
                name={muted ? 'mic-off' : 'mic'}
                size={22}
                color={colors.textPrimary}
              />
            </Pressable>
            <Pressable
              onPress={() => setCameraOff((c) => !c)}
              style={[styles.ctrlBtn, cameraOff && styles.ctrlActive]}
            >
              <Ionicons
                name={cameraOff ? 'videocam-off' : 'videocam'}
                size={22}
                color={colors.textPrimary}
              />
            </Pressable>
            <Pressable
              onPress={() => setSpeakerOn((s) => !s)}
              style={[styles.ctrlBtn, !speakerOn && styles.ctrlActive]}
            >
              <Ionicons
                name={speakerOn ? 'volume-high' : 'volume-mute'}
                size={22}
                color={colors.textPrimary}
              />
            </Pressable>
            <Pressable onPress={handleEndSession} style={styles.endBtn}>
              <Ionicons name="call" size={22} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>
      )}

      {stage === 'ended' && (
        <GlassCard glow style={styles.inviteCard}>
          <Text style={styles.stageTitle}>Session Ended</Text>
          <Text style={styles.stageSub}>
            Would you like to connect with {partner?.displayName ?? 'them'} and
            continue in private chat?
          </Text>
          <View style={styles.inviteActions}>
            <GradientButton
              title="Skip"
              variant="secondary"
              onPress={() => handleConnect(false)}
              style={styles.flexBtn}
            />
            <GradientButton
              title="Connect"
              onPress={() => handleConnect(true)}
              style={styles.flexBtn}
            />
          </View>
        </GlassCard>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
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
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  topTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  stageWrap: {
    flex: 1,
    gap: spacing.xl,
  },
  heroCard: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 61, 113, 0.16)',
    borderWidth: 1,
    borderColor: colors.borderGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  stageSub: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  langWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingVertical: spacing.section,
  },
  radarRing: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: colors.glowPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteCard: {
    alignItems: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  inviteActions: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  videoStage: {
    minHeight: 340,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  timerText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  partnerName: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  nativeNote: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  webVideoContainer: {
    width: '100%',
    position: 'relative',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  ctrlBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlActive: {
    backgroundColor: colors.primary,
  },
  endBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
