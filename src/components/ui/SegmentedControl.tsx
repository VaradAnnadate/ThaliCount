import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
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

import { Colors, Fonts, MIN_TOUCH_TARGET, Motion, Radius, Shadows } from '@/constants/theme';

export interface SegmentItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  activeColor?: string;
  activeTextColor?: string;
  dotColor?: string;
}

export interface SegmentedControlProps<T extends string> {
  items: SegmentItem<T>[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
  size?: 'default' | 'compact';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const PAD = 4;

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  disabled = false,
  size = 'default',
  accessibilityLabel,
  style,
}: SegmentedControlProps<T>) {
  const reduceMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const activeIndex = items.findIndex((item) => item.id === value);
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null;

  const segmentWidth = items.length > 0 && trackWidth > 0 ? (trackWidth - PAD * 2) / items.length : 0;

  const pillX = useSharedValue(0);
  const pillOpacity = useSharedValue(activeIndex >= 0 ? 1 : 0);

  useEffect(() => {
    if (activeIndex < 0 || segmentWidth <= 0) {
      pillOpacity.value = withTiming(0, { duration: 150 });
      return;
    }
    const targetX = activeIndex * segmentWidth;
    if (reduceMotion) {
      pillX.value = targetX;
      pillOpacity.value = 1;
      return;
    }
    if (pillOpacity.value < 0.5) {
      // Snap horizontally when appearing from unselected state ("No reply").
      pillX.value = targetX;
      pillOpacity.value = withTiming(1, { duration: 180, easing: Motion.expo });
    } else {
      pillX.value = withTiming(targetX, {
        duration: Motion.segDuration,
        easing: Motion.expo,
      });
      pillOpacity.value = 1;
    }
  }, [activeIndex, pillOpacity, pillX, reduceMotion, segmentWidth]);

  const animatedPill = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateX: pillX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w !== trackWidth) {
      setTrackWidth(w);
    }
  };

  const handleSelect = (id: T) => {
    if (disabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChange(id);
  };

  const minHeight = size === 'compact' ? 40 : MIN_TOUCH_TARGET;
  const pillBg = activeItem?.activeColor ?? Colors.card;

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      onLayout={handleLayout}
      style={[
        styles.track,
        { minHeight: minHeight + PAD * 2 },
        disabled && styles.disabled,
        style,
      ]}>
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pill,
            {
              width: segmentWidth,
              top: PAD,
              bottom: PAD,
              left: PAD,
              backgroundColor: pillBg,
            },
            !activeItem?.activeColor && styles.pillLightBorder,
            animatedPill,
          ]}
        />
      ) : null}

      {items.map((item) => {
        const selected = item.id === value;
        const textColor = selected
          ? item.activeTextColor ?? Colors.ink
          : Colors.muted;

        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => handleSelect(item.id)}
            style={[styles.segment, { minHeight }]}>
            {item.dotColor ? (
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: selected && item.activeTextColor ? item.activeTextColor : item.dotColor,
                  },
                ]}
              />
            ) : null}
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                size === 'compact' && styles.labelCompact,
                { color: textColor },
                selected && styles.labelSelected,
              ]}>
              {item.label}
              {item.count !== undefined ? ` ${item.count}` : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: Colors.well,
    borderRadius: Radius.pill,
    padding: PAD,
    position: 'relative',
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.65,
  },
  pill: {
    position: 'absolute',
    borderRadius: Radius.pill,
    ...Shadows.card,
  },
  pillLightBorder: {
    borderWidth: 1,
    borderColor: Colors.rim,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    zIndex: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  labelCompact: {
    fontSize: 12.5,
  },
  labelSelected: {
    fontFamily: Fonts.bold,
  },
});
