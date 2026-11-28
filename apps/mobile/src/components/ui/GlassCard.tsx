import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '@/theme';

interface GlassCardProps {
  children: React.ReactNode;
  glow?: boolean;
  style?: ViewStyle;
}

export function GlassCard({ children, glow = false, style }: GlassCardProps) {
  return (
    <View
      style={[
        styles.card,
        glow ? styles.glowBorder : styles.defaultBorder,
        shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
  },
  defaultBorder: {
    borderColor: colors.border,
  },
  glowBorder: {
    borderColor: colors.borderGlow,
  },
});
