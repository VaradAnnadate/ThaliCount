import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { CountUp } from '@/components/ui/CountUp';
import { Colors, Fonts, Motion, Radius, Spacing } from '@/constants/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface DonutSegment {
  id: string;
  label: string;
  value: number;
  color: string;
}

const SIZE = 152;
const STROKE = 20;
const R = (SIZE - STROKE) / 2 - 4;
const CX = SIZE / 2;
const CY = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;
const GAP_RATIO = 0.014;

export interface DonutProps {
  segments: DonutSegment[];
  delay?: number;
}

function DonutSlice({
  startRatio,
  lengthRatio,
  color,
  dimmed,
  nonZeroCount,
  delay,
}: {
  startRatio: number;
  lengthRatio: number;
  color: string;
  dimmed: boolean;
  nonZeroCount: number;
  delay: number;
}) {
  const reduceMotion = useReducedMotion();
  const hasGap = nonZeroCount > 1 && lengthRatio > GAP_RATIO;
  const visibleLen = hasGap ? Math.max(0, lengthRatio - GAP_RATIO) : lengthRatio;
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      return;
    }
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: Motion.chartDuration, easing: Motion.expo })
    );
  }, [delay, lengthRatio, progress, reduceMotion]);

  const animatedProps = useAnimatedProps(() => {
    const drawn = visibleLen * progress.value * CIRCUMFERENCE;
    return {
      strokeDasharray: [drawn, CIRCUMFERENCE],
    };
  });

  const rotation = -90 + (startRatio + (hasGap ? GAP_RATIO / 2 : 0)) * 360;

  return (
    <AnimatedCircle
      cx={CX}
      cy={CY}
      r={R}
      fill="none"
      stroke={color}
      strokeWidth={STROKE}
      strokeLinecap="butt"
      opacity={dimmed ? 0.28 : 1}
      rotation={rotation}
      origin={`${CX}, ${CY}`}
      animatedProps={animatedProps}
    />
  );
}

export function Donut({ segments, delay = 220 }: DonutProps) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  const largest = segments.reduce<DonutSegment | null>(
    (best, seg) => (!best || seg.value > best.value ? seg : best),
    null
  );
  const activeSeg = segments.find((s) => s.id === focusedId) ?? largest;
  const activePct = total > 0 && activeSeg ? Math.round((activeSeg.value / total) * 100) : 0;

  let acc = 0;
  const computed = segments.map((s) => {
    const len = total > 0 ? Math.max(0, s.value) / total : 0;
    const item = { ...s, start: acc, len };
    acc += len;
    return item;
  });

  const nonZeroCount = segments.filter((s) => s.value > 0).length;

  const a11ySummary = segments
    .map((s) => `${s.label}: ${s.value}`)
    .join(', ');

  return (
    <View style={styles.row}>
      <View style={styles.legend}>
        {segments.map((seg) => {
          const isFocused = focusedId === seg.id;
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <Pressable
              key={seg.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={`${seg.label}: ${seg.value} (${pct}%)`}
              onPress={() => setFocusedId((prev) => (prev === seg.id ? null : seg.id))}
              style={[
                styles.legendRow,
                isFocused && styles.legendRowActive,
                focusedId !== null && !isFocused && styles.legendRowDim,
              ]}>
              <View style={[styles.swatch, { backgroundColor: seg.color }]} />
              <Text numberOfLines={1} style={styles.legendLabel}>
                {seg.label}
              </Text>
              <Text style={styles.legendValue}>{seg.value}</Text>
            </Pressable>
          );
        })}
      </View>

      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Response breakdown. ${a11ySummary}`}
        style={styles.chartWrap}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <Circle cx={CX} cy={CY} r={R} fill="none" stroke={Colors.well} strokeWidth={STROKE} />
          {total > 0
            ? computed.map((s, i) =>
                s.len > 0 ? (
                  <DonutSlice
                    key={s.id}
                    startRatio={s.start}
                    lengthRatio={s.len}
                    color={s.color}
                    dimmed={focusedId !== null && focusedId !== s.id}
                    nonZeroCount={nonZeroCount}
                    delay={delay + i * 90}
                  />
                ) : null
              )
            : null}
        </Svg>
        <View pointerEvents="none" style={styles.center}>
          <CountUp value={activePct} suffix="%" style={styles.centerValue} />
          <Text numberOfLines={1} style={styles.centerLabel}>
            {activeSeg ? activeSeg.label : 'No data'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    flexWrap: 'wrap',
  },
  legend: {
    flex: 1,
    minWidth: 140,
    gap: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    minHeight: 40,
  },
  legendRowActive: {
    backgroundColor: Colors.well,
  },
  legendRowDim: {
    opacity: 0.42,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendLabel: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13.5,
    color: Colors.muted,
  },
  legendValue: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  chartWrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: SIZE - STROKE * 2 - 18,
  },
  centerValue: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.8,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  centerLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.faint,
    marginTop: 1,
  },
});
