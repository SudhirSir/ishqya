import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { TextField } from '@/components/ui/TextField';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, spacing, typography } from '@/theme';

export default function SafetyCentreScreen() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [appealText, setAppealText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<
    'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED'
  >('UNVERIFIED');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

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

  const handleSubmitVerification = async () => {
    setFeedback(null);
    if (!accessToken) {
      setFeedback({
        type: 'error',
        message: 'Please sign in to submit profile verification.',
      });
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.submitVerification(accessToken, 'selfie_liveness');
      setVerificationStatus('PENDING');
      setFeedback({
        type: 'success',
        message:
          'Verification submitted! Our trust & safety team will review your request.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAppeal = async () => {
    setFeedback(null);
    if (!accessToken || !appealText.trim()) return;
    try {
      await apiClient.submitAppeal(accessToken, appealText.trim());
      setAppealText('');
      setFeedback({
        type: 'success',
        message: 'Your appeal has been logged for moderation review.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    }
  };

  return (
    <ScreenContainer scroll contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Safety Centre</Text>
        <View style={styles.placeholder} />
      </View>

      <GlassCard glow style={styles.card}>
        <View style={styles.row}>
          <Ionicons name="shield-checkmark" size={24} color={colors.accent} />
          <Text style={styles.cardTitle}>Community Guidelines</Text>
        </View>
        <Text style={styles.cardBody}>
          • Strictly 18+ adults only.{'\n'}
          • Mutual consent before private chat or Random Video Chat.{'\n'}
          • Zero tolerance for harassment, impersonation, or spam.{'\n'}
          • Private conversations are never automatically recorded.
        </Text>
      </GlassCard>

      {feedback && (
        <GlassCard
          style={{
            borderColor:
              feedback.type === 'error' ? colors.danger : colors.accent,
          }}
        >
          <Text
            style={{
              ...typography.caption,
              color: feedback.type === 'error' ? colors.danger : colors.accent,
            }}
          >
            {feedback.message}
          </Text>
        </GlassCard>
      )}

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>
          Profile & Age Verification ({verificationStatus})
        </Text>
        <Text style={styles.cardBody}>
          {verificationStatus === 'VERIFIED'
            ? 'Your profile is verified with a trust badge across ISHQYA.'
            : verificationStatus === 'PENDING'
              ? 'Your verification request is currently pending review.'
              : 'Earn a verified badge on your profile and build trust across ISHQYA.'}
        </Text>
        <GradientButton
          title={
            verificationStatus === 'VERIFIED'
              ? 'Verified'
              : verificationStatus === 'PENDING'
                ? 'Pending Review'
                : 'Request Verification'
          }
          loading={submitting}
          disabled={
            verificationStatus === 'VERIFIED' || verificationStatus === 'PENDING'
          }
          onPress={handleSubmitVerification}
        />
      </GlassCard>

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>Submit Moderation Appeal</Text>
        <TextField
          placeholder="Describe why your account or content should be reviewed..."
          multiline
          numberOfLines={3}
          value={appealText}
          onChangeText={setAppealText}
          style={{ minHeight: 84, textAlignVertical: 'top' }}
        />
        <GradientButton
          title="Submit Appeal"
          variant="secondary"
          disabled={!appealText.trim()}
          onPress={handleSubmitAppeal}
        />
      </GlassCard>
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
  card: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  cardBody: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },
});
