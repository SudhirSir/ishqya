import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Chip } from '@/components/ui/Chip';
import { TextField } from '@/components/ui/TextField';
import { GradientButton } from '@/components/ui/GradientButton';
import { COUNTRY_CODES } from '@/constants/options';
import { apiClient } from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, spacing, typography } from '@/theme';

export default function PhoneEntryScreen() {
  const router = useRouter();
  const initialCountry = useAuthStore((s) => s.countryCode);
  const initialPhone = useAuthStore((s) => s.phoneNumber);
  const setPhone = useAuthStore((s) => s.setPhone);

  const mode = useAuthStore((s) => s.mode);
  const isAgeConfirmed = useAuthStore((s) => s.isAgeConfirmed);
  const birthYearStr = useOnboardingStore((s) => s.birthYear);
  const [countryCode, setCountryCode] = useState(initialCountry || '+91');
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [loading, setLoading] = useState(false);

  const digits = phoneNumber.replace(/[^0-9]/g, '');
  const isValid = digits.length >= 8 && digits.length <= 12;

  const handleSendOtp = async () => {
    if (!isValid || loading) return;
    setLoading(true);
    setPhone(countryCode, digits);
    try {
      await apiClient.requestOtp({
        countryCode,
        phoneNumber: digits,
        mode,
        birthYear: birthYearStr ? Number(birthYearStr) : undefined,
        isAgeConfirmed: mode === 'signup' ? isAgeConfirmed : undefined,
      });
    } catch {
      // Backend may be offline in local UI-only preview; continue to OTP screen.
    } finally {
      setLoading(false);
      router.push('/(auth)/otp');
    }
  };

  return (
    <ScreenContainer scroll keyboardAvoiding contentContainerStyle={styles.content}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backBtn}
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
      </Pressable>

      <View style={styles.header}>
        <Text style={styles.title}>What&apos;s your mobile number?</Text>
        <Text style={styles.subtitle}>
          We&apos;ll send a one-time verification code to keep your account safe.
        </Text>
      </View>

      <View style={styles.countryRow}>
        {COUNTRY_CODES.map((c) => (
          <Chip
            key={c.code}
            label={c.label}
            selected={countryCode === c.code}
            onPress={() => setCountryCode(c.code)}
          />
        ))}
      </View>

      <TextField
        label="Mobile Number"
        placeholder="98765 43210"
        keyboardType="phone-pad"
        maxLength={14}
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        prefix={<Text style={styles.prefixText}>{countryCode}</Text>}
        helperText="Never shared publicly. Used only for account security."
      />

      <View style={styles.footer}>
        <GradientButton
          title="Send Verification Code"
          disabled={!isValid}
          loading={loading}
          onPress={handleSendOtp}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  header: {
    gap: spacing.sm,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  countryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  prefixText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
});
