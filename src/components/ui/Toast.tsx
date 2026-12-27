import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon } from '@/components/AppIcon';
import { Colors, Fonts, Motion, Radius, Shadows } from '@/constants/theme';

export interface ToastProps {
  message: string | null;
  tone?: 'success' | 'error';
  onHide?: () => void;
  duration?: number;
}

export function Toast({
  message,
  tone = 'success',
  onHide,
  duration = 2400,
}: ToastProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(reduceMotion ? 0 : 18);

  useEffect(() => {
    if (!message) {
      opacity.value = withTiming(0, { duration: 160 });
      translateY.value = reduceMotion ? 0 : withTiming(14, { duration: 180 });
      return;
    }

    if (reduceMotion) {
      opacity.value = 1;
      translateY.value = 0;
    } else {
      opacity.value = withTiming(1, { duration: 220, easing: Motion.expo });
      translateY.value = withTiming(0, { duration: 300, easing: Motion.expo });
    }

    const timer = setTimeout(() => {
      onHide?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, message, onHide, opacity, reduceMotion, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!message) return null;

  const isError = tone === 'error';

  const bottomOffset = Platform.OS === 'ios' ? Math.max(insets.bottom, 16) + 74 : 18;

  return (
    <View pointerEvents="none" style={[styles.overlay, { bottom: bottomOffset }]}>
      <Animated.View style={[styles.pill, animStyle]}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isError ? Colors.notComing : Colors.coming },
          ]}>
          <AppIcon
            name={isError ? 'close' : 'check'}
            size={14}
            color={Colors.onInk}
          />
        </View>
        <Text numberOfLines={2} style={styles.text}>
          {message}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 18,
    alignItems: 'center',
    zIndex: 50,
  },
  pill: {
    maxWidth: 360,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.ink,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 18,
    borderRadius: Radius.pill,
    ...Shadows.floating,
  },
  iconCircle: {
    width: 24,
    height: 24,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    color: Colors.onInk,
    flexShrink: 1,
  },
});
