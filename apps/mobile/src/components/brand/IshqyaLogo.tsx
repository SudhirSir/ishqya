import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { colors, typography } from '@/theme';

interface IshqyaLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  tagline?: string;
  style?: ViewStyle;
}

/**
 * ISHQYA brand emblem: rounded purple-to-pink video-camera speech bubble
 * with a friendly smile, camera lens, and spark rays.
 */
export function IshqyaLogo({
  size = 64,
  showWordmark = false,
  showTagline = false,
  tagline = 'RANDOM VIDEO CHAT',
  style,
}: IshqyaLogoProps) {
  return (
    <View style={[styles.container, style]}>
      <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
        <Defs>
          <SvgLinearGradient
            id="ishqyaGrad"
            x1="14"
            y1="26"
            x2="104"
            y2="98"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor="#8B5CF6" />
            <Stop offset="0.52" stopColor="#C026D3" />
            <Stop offset="1" stopColor="#FF4D9D" />
          </SvgLinearGradient>
        </Defs>

        {/* Three spark rays top-right */}
        <Path
          d="M78 24L81 14M87 29L96 22M91 37L101 35"
          stroke="url(#ishqyaGrad)"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Rounded camera-bubble body */}
        <Rect
          x="18"
          y="34"
          width="62"
          height="54"
          rx="18"
          stroke="url(#ishqyaGrad)"
          strokeWidth="9"
          fill="#0D0B12"
        />

        {/* Speech bubble pointer bottom-left */}
        <Path
          d="M27 83L21 97L38 87Z"
          fill="url(#ishqyaGrad)"
        />

        {/* Friendly smile inside */}
        <Path
          d="M39 61C43 68 55 68 59 61"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Video camera lens trapezoid on right */}
        <Path
          d="M84 52L101 41C103.5 39.5 106 41.2 106 44.2V77.8C106 80.8 103.5 82.5 101 81L84 70V52Z"
          fill="url(#ishqyaGrad)"
        />
      </Svg>

      {showWordmark && (
        <View style={styles.wordmarkRow}>
          <Text style={styles.wordmark}>ISH</Text>
          <View style={styles.qWrap}>
            <Text style={styles.wordmark}>O</Text>
            <View style={styles.qTail} />
          </View>
          <Text style={styles.wordmark}>YA</Text>
        </View>
      )}

      {showTagline && <Text style={styles.tagline}>{tagline}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  wordmark: {
    ...typography.display,
    fontSize: 34,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: 3.5,
  },
  qWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qTail: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: '#E838B8',
    transform: [{ rotate: '42deg' }],
  },
  tagline: {
    ...typography.micro,
    fontSize: 12,
    letterSpacing: 3.2,
    color: colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
});
