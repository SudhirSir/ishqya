import { colors } from './colors';
import { gradients } from './gradients';
import { shadows } from './shadows';
import { radius, spacing } from './spacing';
import { typography } from './typography';

export const theme = {
  colors,
  gradients,
  typography,
  spacing,
  radius,
  shadows,
} as const;

export { colors, gradients, radius, shadows, spacing, typography };
export type Theme = typeof theme;
