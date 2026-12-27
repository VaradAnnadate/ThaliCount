import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Motion, Radius, Shadows, Spacing } from '@/constants/theme';

export interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'ink' | 'muted';
  delayIndex?: number;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  variant = 'default',
  delayIndex = 0,
  padded = true,
  style,
}: CardProps) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const translateY = useSharedValue(reduceMotion ? 0 : Motion.enterOffset);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }
    const delay = Math.max(0, delayIndex) * Motion.stagger;
    opacity.value = withDelay(
      delay,
      withTiming(1, { duration: Motion.enterDuration, easing: Motion.expo })
    );
    translateY.value = withDelay(
      delay,
      withTiming(0, { duration: Motion.enterDuration, easing: Motion.expo })
    );
  }, [delayIndex, opacity, reduceMotion, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const isInk = variant === 'ink';
  const isMuted = variant === 'muted';

  return (
    <Animated.View
      style={[
        styles.base,
        isInk ? styles.ink : isMuted ? styles.muted : styles.default,
        padded && styles.padded,
        animatedStyle,
        style,
      ]}>
      {children}
    </Animated.View>
  );
}

export function CardHairline({ ink = false }: { ink?: boolean }) {
  return (
    <View
      style={{
        height: 1,
        backgroundColor: ink ? Colors.onInkHairline : Colors.hairline,
      }}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadows.card,
  },
  default: {
    backgroundColor: Colors.card,
    borderColor: Colors.rim,
  },
  muted: {
    backgroundColor: Colors.cardMuted,
    borderColor: Colors.rim,
  },
  ink: {
    backgroundColor: Colors.ink,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  padded: {
    padding: Spacing.cardPad,
  },
});
