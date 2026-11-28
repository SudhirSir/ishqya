import React from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { OnboardingStepLayout } from '@/components/onboarding/OnboardingStepLayout';
import { useOnboardingStore } from '@/store/useOnboardingStore';
import { colors, radius, spacing, typography } from '@/theme';

const SLOT_COUNT = 6;

export default function OnboardingPhotosScreen() {
  const router = useRouter();
  const photos = useOnboardingStore((s) => s.photos);
  const setField = useOnboardingStore((s) => s.setField);

  const handlePickPhoto = async (index: number) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Photo Permission Needed',
        'Please allow photo library access to add profile photos.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      const next = [...photos];
      if (index < next.length) {
        next[index] = result.assets[0].uri;
      } else {
        next.push(result.assets[0].uri);
      }
      setField('photos', next.slice(0, SLOT_COUNT));
    }
  };

  const handleRemovePhoto = (index: number) => {
    setField(
      'photos',
      photos.filter((_, i) => i !== index)
    );
  };

  return (
    <OnboardingStepLayout
      step={2}
      title="Add your photos"
      subtitle="Add up to 6 photos. You can add them now or skip and upload later."
      onNext={() => router.push('/(onboarding)/identity')}
      secondaryLabel={photos.length === 0 ? 'Add photos later' : undefined}
      onSecondary={() => router.push('/(onboarding)/identity')}
    >
      <View style={styles.grid}>
        {Array.from({ length: SLOT_COUNT }).map((_, index) => {
          const uri = photos[index];
          return (
            <Pressable
              key={index}
              onPress={() => handlePickPhoto(index)}
              style={[styles.slot, index === 0 && styles.mainSlot]}
            >
              {uri ? (
                <>
                  <Image source={{ uri }} style={styles.photo} resizeMode="cover" />
                  <Pressable
                    onPress={() => handleRemovePhoto(index)}
                    style={styles.removeBtn}
                    accessibilityLabel="Remove photo"
                  >
                    <Ionicons name="close" size={14} color={colors.textPrimary} />
                  </Pressable>
                  {index === 0 && (
                    <View style={styles.mainTag}>
                      <Text style={styles.mainTagText}>MAIN</Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.emptySlot}>
                  <Ionicons name="add" size={24} color={colors.accent} />
                  {index === 0 && <Text style={styles.slotHint}>Main</Text>}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.tip}>
        Tip: Clear, recent portraits get better conversations. Photos stay local
        until backend upload is connected in Phase 2.
      </Text>
    </OnboardingStepLayout>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  slot: {
    width: '30.5%',
    aspectRatio: 3 / 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderStyle: 'dashed',
    overflow: 'hidden',
    position: 'relative',
  },
  mainSlot: {
    borderColor: colors.borderGlow,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  emptySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  slotHint: {
    ...typography.micro,
    color: colors.textSecondary,
  },
  removeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(13, 11, 18, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainTag: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  mainTagText: {
    ...typography.micro,
    color: colors.textPrimary,
  },
  tip: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 19,
  },
});
