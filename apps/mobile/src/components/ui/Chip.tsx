import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { colors, gradients, radius, spacing, typography } from '@/theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  highlighted?: boolean;
  leftIcon?: React.ReactNode;
  style?: ViewStyle;
}

export function Chip({
  label,
  selected = false,
  onPress,
  highlighted = false,
  leftIcon,
  style,
}: ChipProps) {
  const handlePress = () => {
    if (!onPress) return;
    Haptics.selectionAsync().catch(() => {});
    onPress();
  };

  if (selected) {
    return (
      <Pressable onPress={handlePress} disabled={!onPress} style={[styles.wrapper, style]}>
        <LinearGradient
          colors={gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.chip}
        >
          {leftIcon}
          <Text style={[styles.text, styles.selectedText]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={!onPress}
      style={[
        styles.wrapper,
        styles.chip,
        highlighted ? styles.highlightedChip : styles.defaultChip,
        style,
      ]}
    >
      {leftIcon}
      <Text style={[styles.text, highlighted && styles.highlightedText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  defaultChip: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  highlightedChip: {
    backgroundColor: 'rgba(255, 61, 113, 0.14)',
    borderWidth: 1,
    borderColor: colors.borderGlow,
  },
  text: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  selectedText: {
    color: colors.textPrimary,
  },
  highlightedText: {
    color: colors.accent,
  },
});
