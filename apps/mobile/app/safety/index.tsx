import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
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

  const handleSubmitVerification = async () => {
    if (!accessToken) {
      Alert.alert('Sign In Required', 'Sign in to submit profile verification.');
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.submitVerification(accessToken, 'selfie_liveness');
      Alert.alert(
        'Verification Submitted',
        'Our trust & safety team will review your verification request.'
      );
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAppeal = async () => {
    if (!accessToken || !appealText.trim()) return;
    try {
      await apiClient.submitAppeal(accessToken, appealText.trim());
      setAppealText('');
      Alert.alert('Appeal Submitted', 'Your appeal has been logged for review.');
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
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

      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>Profile & Age Verification</Text>
        <Text style={styles.cardBody}>
          Earn a verified badge on your profile and build trust across ISHQYA.
        </Text>
        <GradientButton
          title="Request Verification"
          loading={submitting}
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
