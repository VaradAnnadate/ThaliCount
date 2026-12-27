import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import Animated, {
  runOnJS,
  useAnimatedProps,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { CountUp } from '@/components/ui/CountUp';
import { Colors, Fonts, Motion } from '@/constants/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const TICKS = 29;
const RADIUS = 88;
const CX = 120;
const CY = 122;
const ARC_LENGTH = Math.PI * RADIUS;
const GAUGE_ARC = `M ${CX - RADIUS} ${CY} A ${RADIUS} ${RADIUS} 0 0 1 ${CX + RADIUS} ${CY}`;

const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const angle = Math.PI - (i / (TICKS - 1)) * Math.PI;
  const r1 = 104;
  const r2 = i % 5 === 0 ? 114 : 109;
  return {
    x1: CX + r1 * Math.cos(angle),
    y1: CY - r1 * Math.sin(angle),
    x2: CX + r2 * Math.cos(angle),
    y2: CY - r2 * Math.sin(angle),
  };
});

export interface SemiGaugeProps {
  /** Replies received (coming + not coming). */
  value: number;
  /** Total staff count (coming + not coming + no reply). */
  total: number;
  /** Renders in light colors on ink card, or dark colors on light card. */
  variant?: 'ink' | 'light';
  delay?: number;
}

export function SemiGauge({ value, total, variant = 'ink', delay = 180 }: SemiGaugeProps) {
  const reduceMotion = useReducedMotion();
  const safeTotal = Math.max(0, total);
  const ratio = safeTotal > 0 ? Math.max(0, Math.min(1, value / safeTotal)) : 0;

  const progress = useSharedValue(reduceMotion ? ratio : 0);
  const [litCount, setLitCount] = useState(
    reduceMotion ? (ratio > 0.01 ? Math.round(ratio * (TICKS - 1)) : -1) : -1
  );

  useEffect(() => {
    if (reduceMotion) {
      progress.value = ratio;
      setLitCount(ratio > 0.01 ? Math.round(ratio * (TICKS - 1)) : -1);
      return;
    }
    progress.value = withDelay(
      delay,
      withTiming(ratio, { duration: Motion.chartDuration, easing: Motion.expo })
    );
  }, [delay, progress, ratio, reduceMotion]);

  useDerivedValue(() => {
    const nextLit = progress.value > 0.005 ? Math.round(progress.value * (TICKS - 1)) : -1;
    runOnJS(setLitCount)(nextLit);
  });

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: ARC_LENGTH * (1 - progress.value),
  }));

  const knobOuterProps = useAnimatedProps(() => {
    const angle = Math.PI - progress.value * Math.PI;
    return {
      cx: CX + RADIUS * Math.cos(angle),
      cy: CY - RADIUS * Math.sin(angle),
    };
  });

  const knobInnerProps = useAnimatedProps(() => {
    const angle = Math.PI - progress.value * Math.PI;
    return {
      cx: CX + RADIUS * Math.cos(angle),
      cy: CY - RADIUS * Math.sin(angle),
    };
  });

  const isInk = variant === 'ink';
  const strokePrimary = isInk ? Colors.onInk : Colors.ink;
  const strokeWell = isInk ? 'rgba(246, 246, 244, 0.14)' : Colors.well;
  const gradStart = isInk ? 'rgba(246, 246, 244, 0.35)' : 'rgba(18, 18, 18, 0.30)';
  const gradEnd = isInk ? Colors.onInk : Colors.ink;
  const percent = Math.round(ratio * 100);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${value} of ${safeTotal} staff replied, ${percent} percent`}
      accessibilityValue={{ min: 0, max: safeTotal || 1, now: value }}
      style={styles.wrap}>
      <Svg viewBox="0 0 240 134" width="100%" height={148}>
        <Defs>
          <LinearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={gradStart} />
            <Stop offset="1" stopColor={gradEnd} />
          </LinearGradient>
        </Defs>

        {TICK_LINES.map((t, i) => (
          <Line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={strokePrimary}
            strokeWidth={2}
            strokeLinecap="round"
            opacity={i <= litCount ? 0.88 : 0.16}
          />
        ))}

        <Path
          d={GAUGE_ARC}
          fill="none"
          stroke={strokeWell}
          strokeWidth={14}
          strokeLinecap="round"
        />

        <AnimatedPath
          d={GAUGE_ARC}
          fill="none"
          stroke="url(#gaugeGrad)"
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTH}
          animatedProps={arcProps}
        />

        {safeTotal > 0 ? (
          <>
            <AnimatedCircle
              r={9.5}
              fill={isInk ? Colors.ink : Colors.card}
              stroke={strokePrimary}
              strokeWidth={3}
              animatedProps={knobOuterProps}
            />
            <AnimatedCircle
              r={3.5}
              fill={strokePrimary}
              animatedProps={knobInnerProps}
            />
          </>
        ) : null}
      </Svg>

      <View pointerEvents="none" style={styles.center}>
        <CountUp
          value={value}
          delay={delay}
          style={[
            styles.valueText,
            { color: isInk ? Colors.onInk : Colors.ink },
          ]}
        />
        <Text
          style={[
            styles.subText,
            { color: isInk ? Colors.onInkMuted : Colors.faint },
          ]}>
          of {safeTotal} staff replied
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 280,
    alignSelf: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  center: {
    position: 'absolute',
    bottom: 6,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  valueText: {
    fontFamily: Fonts.bold,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  subText: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    lineHeight: 16,
    marginTop: 2,
  },
});
