import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { IshqyaLogo } from '@/components/brand/IshqyaLogo';
import { useAuthStore } from '@/store/useAuthStore';
import { colors, gradients } from '@/theme';

export default function SplashScreen() {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const accessToken = useAuthStore((s) => s.accessToken);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  const logoScale = useSharedValue(0.84);
  const logoOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.35);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.back(1.3)) });

    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.22, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.65, { duration: 1100 }),
        withTiming(0.25, { duration: 1100 })
      ),
      -1,
      false
    );

    if (!hasHydrated) return;

    const timer = setTimeout(() => {
      if (status === 'authenticated' || (accessToken && status !== 'onboarding')) {
        router.replace('/(tabs)/home');
      } else if (accessToken && status === 'onboarding') {
        router.replace('/(onboarding)/profile');
      } else {
        router.replace('/(auth)/welcome');
      }
    }, 1700);

    return () => clearTimeout(timer);
  }, [accessToken, hasHydrated, logoOpacity, logoScale, pulseOpacity, pulseScale, router, status]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={gradients.ambientTop}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[styles.glowOrb, glowStyle]} />
      <Animated.View style={logoStyle}>
        <IshqyaLogo size={112} showWordmark showTagline />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  glowOrb: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.glowPrimary,
  },
});
