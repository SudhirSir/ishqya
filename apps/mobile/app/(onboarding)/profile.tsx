import React from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { TextField } from '@/components/ui/TextField';
import { isValidUsername } from '@/constants/options';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, typography } from '@/theme';

export default function OnboardingProfileScreen() {
  const router = useRouter();
  const displayName = useOnboardingStore((s) => s.displayName);
  const username = useOnboardingStore((s) => s.username);
  const bio = useOnboardingStore((s) => s.bio);
  const setField = useOnboardingStore((s) => s.setField);

  const normalizedUsername = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
  const usernameOk = isValidUsername(normalizedUsername);
  const nameOk = displayName.trim().length >= 2;

  return (
    <OnboardingStepLayout
      step={1}
      canGoBack={false}
      title="Create your profile"
      subtitle="Choose how you appear on ISHQYA. You can refine this anytime."
      ctaDisabled={!nameOk || !usernameOk}
      onNext={() => router.push('/(onboarding)/photos')}
    >
      <TextField
        label="Display Name"
        placeholder="e.g. Aarav, Meera"
        maxLength={30}
        value={displayName}
        onChangeText={(val) => setField('displayName', val)}
        helperText="First name or nickname (2–30 characters)."
      />

      <TextField
        label="Username"
        placeholder="your_handle"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        value={normalizedUsername}
        onChangeText={(val) =>
          setField('username', val.toLowerCase().replace(/[^a-z0-9_]/g, ''))
        }
        prefix={
          <Text style={{ ...typography.bodyMedium, color: colors.accent }}>@</Text>
        }
        helperText="3–20 lowercase letters, numbers, or underscores."
        error={
          normalizedUsername.length > 0 && !usernameOk
            ? 'Username must be 3–20 characters (a–z, 0–9, _).'
            : undefined
        }
      />

      <TextField
        label="Short Bio (Optional)"
        placeholder="A line about your vibe, music taste, or ideal Sunday..."
        multiline
        numberOfLines={3}
        maxLength={180}
        value={bio}
        onChangeText={(val) => setField('bio', val)}
        style={{ minHeight: 92, textAlignVertical: 'top' }}
        helperText={`${bio.length}/180 characters`}
      />
    </OnboardingStepLayout>
  );
}
