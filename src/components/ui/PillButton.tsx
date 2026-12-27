import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon } from '@/components/AppIcon';
import { Colors, Fonts, MIN_TOUCH_TARGET, Motion, Radius, Spacing } from '@/constants/theme';
import type { AndroidSymbol } from 'expo-symbols';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PillButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'ink' | 'surface' | 'outline' | 'subtle' | 'danger';
  icon?: AndroidSymbol;
  rightIcon?: AndroidSymbol;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  haptic?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function PillButton({
  label,
  onPress,
  variant = 'ink',
  icon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  haptic = true,
  accessibilityLabel,
  style,
}: PillButtonProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;

  const textColor =
    variant === 'ink'
      ? Colors.onInk
      : variant === 'danger'
        ? Colors.notComing
        : Colors.ink;

  const handlePressIn = () => {
    if (!reduceMotion && !isDisabled) {
      scale.value = withTiming(Motion.pressScale, {
        duration: Motion.pressDuration,
        easing: Motion.expo,
      });
    }
  };

  const handlePressOut = () => {
    if (!reduceMotion) {
      scale.value = withTiming(1, {
        duration: Motion.pressDuration + 40,
        easing: Motion.expo,
      });
    }
  };

  const handlePress = () => {
    if (isDisabled) return;
    if (haptic) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.base,
        variant === 'ink' && styles.ink,
        variant === 'surface' && styles.surface,
        variant === 'outline' && styles.outline,
        variant === 'subtle' && styles.subtle,
        variant === 'danger' && styles.danger,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        animatedStyle,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon ? <AppIcon name={icon} size={18} color={textColor} /> : null}
          <Text numberOfLines={1} style={[styles.label, { color: textColor }]}>
            {label}
          </Text>
          {rightIcon ? <AppIcon name={rightIcon} size={18} color={textColor} /> : null}
        </>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.cardPad,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  fullWidth: {
    width: '100%',
  },
  ink: {
    backgroundColor: Colors.ink,
  },
  surface: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.rim,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  subtle: {
    backgroundColor: Colors.well,
  },
  danger: {
    backgroundColor: Colors.notComingBg,
    borderWidth: 1,
    borderColor: 'rgba(177, 65, 42, 0.22)',
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    letterSpacing: -0.1,
  },
});
