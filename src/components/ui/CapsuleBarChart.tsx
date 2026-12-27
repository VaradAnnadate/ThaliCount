import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { Colors, Fonts, Motion, Radius, Shadows, Spacing } from '@/constants/theme';

export interface CapsuleBarDatum {
  key: string;
  label: string;
  subLabel: string;
  booked: number;
  served: number | null;
}

export interface CapsuleBarChartProps {
  data: CapsuleBarDatum[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  height?: number;
}

function AnimatedBar({
  ratio,
  barHeight,
  delay,
  children,
}: {
  ratio: number;
  barHeight: number;
  delay: number;
  children: React.ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const targetH = Math.max(ratio > 0 ? 12 : 0, Math.round(ratio * barHeight));
  const animatedH = useSharedValue(reduceMotion ? targetH : 0);

  useEffect(() => {
    if (reduceMotion) {
      animatedH.value = targetH;
      return;
    }
    animatedH.value = withDelay(
      delay,
      withTiming(targetH, { duration: Motion.chartDuration, easing: Motion.expo })
    );
  }, [animatedH, delay, reduceMotion, targetH]);

  const style = useAnimatedStyle(() => ({
    height: animatedH.value,
  }));

  return <Animated.View style={[styles.barFill, style]}>{children}</Animated.View>;
}

/**
 * Corbel-inspired capsule bar chart:
 * - Booked: hatched capsule bar
 * - Served: solid ink (#121212) capsule bar
 * Tap any day to highlight it and show the floating black tooltip.
 */
export function CapsuleBarChart({
  data,
  selectedKey,
  onSelect,
  height = 148,
}: CapsuleBarChartProps) {
  const [patternId] = useState(() => `hatch-${Math.random().toString(36).slice(2, 8)}`);

  const maxValue = Math.max(
    4,
    ...data.map((d) => Math.max(d.booked, d.served ?? 0))
  );
  // Round up cleanly for a crisp grid ceiling.
  const ceiling = Math.ceil(maxValue / 2) * 2;
  const activeItem = data.find((d) => d.key === selectedKey) ?? null;

  const a11yLabel = data
    .map(
      (d) =>
        `${d.label}: ${d.booked} booked, ${d.served !== null ? `${d.served} served` : 'not recorded'}`
    )
    .join('. ');

  const handlePress = (key: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelect(key);
  };

  const diff =
    activeItem && activeItem.served !== null
      ? activeItem.served - activeItem.booked
      : null;

  return (
    <View accessible accessibilityLabel={`Booked versus served chart. ${a11yLabel}`}>
      {/* Legend + floating tooltip area */}
      <View style={styles.topBar}>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={styles.legendHatch}>
              <Svg width={12} height={12}>
                <Defs>
                  <Pattern
                    id={`${patternId}-leg`}
                    width={5}
                    height={5}
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)">
                    <Line
                      x1={0}
                      y1={0}
                      x2={0}
                      y2={5}
                      stroke={Colors.ink}
                      strokeOpacity={0.35}
                      strokeWidth={1.6}
                    />
                  </Pattern>
                </Defs>
                <Rect
                  x={0}
                  y={0}
                  width={12}
                  height={12}
                  rx={4}
                  fill={`url(#${patternId}-leg)`}
                />
              </Svg>
            </View>
            <Text style={styles.legendText}>Booked</Text>
          </View>

          <View style={styles.legendItem}>
            <View style={styles.legendSolid} />
            <Text style={styles.legendText}>Served</Text>
          </View>
        </View>

        <Text style={styles.ceilingLabel}>max {ceiling}</Text>
      </View>

      {activeItem ? (
        <View style={styles.tooltip}>
          <View style={styles.tooltipHead}>
            <Text style={styles.tooltipDate}>
              {activeItem.label}, {activeItem.subLabel}
            </Text>
            {diff !== null ? (
              <Text
                style={[
                  styles.tooltipDiff,
                  diff === 0 && { color: '#9CE0C9' },
                  diff > 0 && { color: '#F5C97B' },
                  diff < 0 && { color: '#F2A394' },
                ]}>
                {diff === 0 ? 'Exact' : diff > 0 ? `+${diff} extra` : `${Math.abs(diff)} less`}
              </Text>
            ) : null}
          </View>
          <View style={styles.tooltipMetrics}>
            <Text style={styles.tooltipMetric}>
              Booked <Text style={styles.tooltipVal}>{activeItem.booked}</Text>
            </Text>
            <Text style={styles.tooltipDot}>·</Text>
            <Text style={styles.tooltipMetric}>
              Served{' '}
              <Text style={styles.tooltipVal}>
                {activeItem.served !== null ? activeItem.served : '—'}
              </Text>
            </Text>
          </View>
        </View>
      ) : null}

      {/* Chart grid */}
      <View style={[styles.chartArea, { height: height + 34 }]}>
        <View style={[styles.gridLines, { height }]}>
          <View style={styles.gridLine} />
          <View style={styles.gridLine} />
          <View style={styles.gridLine} />
        </View>

        <View style={styles.barsRow}>
          {data.map((item, idx) => {
            const isSelected = item.key === selectedKey;
            const bookedRatio = ceiling > 0 ? item.booked / ceiling : 0;
            const servedRatio = ceiling > 0 && item.served !== null ? item.served / ceiling : 0;
            const barWidth = data.length <= 5 ? 28 : 12;

            return (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${item.label} ${item.subLabel}: ${item.booked} booked, ${item.served !== null ? `${item.served} served` : 'not recorded'}`}
                onPress={() => handlePress(item.key)}
                style={[styles.group, isSelected && styles.groupSelected]}>
                <View style={[styles.pairTrack, { height }]}>
                  {/* Booked (hatched capsule) */}
                  <View style={[styles.slot, { width: barWidth, height }]}>
                    <AnimatedBar ratio={bookedRatio} barHeight={height} delay={idx * 70}>
                      <View style={styles.hatchCapsule}>
                        <Svg width="100%" height="100%">
                          <Defs>
                            <Pattern
                              id={`${patternId}-${idx}`}
                              width={7}
                              height={7}
                              patternUnits="userSpaceOnUse"
                              patternTransform="rotate(45)">
                              <Line
                                x1={0}
                                y1={0}
                                x2={0}
                                y2={7}
                                stroke={Colors.hatchStroke}
                                strokeWidth={2.2}
                              />
                            </Pattern>
                          </Defs>
                          <Rect
                            x={0}
                            y={0}
                            width="100%"
                            height="100%"
                            fill={`url(#${patternId}-${idx})`}
                          />
                        </Svg>
                      </View>
                    </AnimatedBar>
                  </View>

                  {/* Served (solid ink capsule) */}
                  <View style={[styles.slot, { width: barWidth, height }]}>
                    {item.served !== null ? (
                      <AnimatedBar
                        ratio={servedRatio}
                        barHeight={height}
                        delay={idx * 70 + 100}>
                        <View
                          style={[
                            styles.solidCapsule,
                            isSelected && styles.solidCapsuleActive,
                          ]}
                        />
                      </AnimatedBar>
                    ) : (
                      <View style={styles.emptyDot} />
                    )}
                  </View>
                </View>

                <Text
                  numberOfLines={1}
                  style={[styles.xLabel, isSelected && styles.xLabelSelected]}>
                  {item.label}
                </Text>
                <Text numberOfLines={1} style={styles.xSub}>
                  {item.subLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.gap,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendHatch: {
    width: 12,
    height: 12,
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.hatchBg,
  },
  legendSolid: {
    width: 12,
    height: 12,
    borderRadius: 4,
    backgroundColor: Colors.ink,
  },
  legendText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    color: Colors.muted,
  },
  ceilingLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.faint,
    fontVariant: ['tabular-nums'],
  },
  tooltip: {
    backgroundColor: Colors.ink,
    borderRadius: Radius.inner,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
    gap: 4,
    ...Shadows.floating,
  },
  tooltipHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  tooltipDate: {
    fontFamily: Fonts.bold,
    fontSize: 13.5,
    color: Colors.onInk,
  },
  tooltipDiff: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  tooltipMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tooltipMetric: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.onInkMuted,
  },
  tooltipVal: {
    fontFamily: Fonts.bold,
    color: Colors.onInk,
    fontVariant: ['tabular-nums'],
  },
  tooltipDot: {
    color: Colors.onInkMuted,
  },
  chartArea: {
    position: 'relative',
    justifyContent: 'flex-end',
  },
  gridLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    justifyContent: 'space-between',
  },
  gridLine: {
    height: 1,
    backgroundColor: Colors.hairline,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    gap: 6,
  },
  group: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 6,
    borderRadius: Radius.inner,
  },
  groupSelected: {
    backgroundColor: Colors.well,
  },
  pairTrack: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
  },
  slot: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: Radius.pill,
  },
  hatchCapsule: {
    flex: 1,
    backgroundColor: Colors.hatchBg,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.hairline,
    overflow: 'hidden',
  },
  solidCapsule: {
    flex: 1,
    backgroundColor: 'rgba(18, 18, 18, 0.78)',
    borderRadius: Radius.pill,
  },
  solidCapsuleActive: {
    backgroundColor: Colors.ink,
  },
  emptyDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: Colors.hairline,
    marginBottom: 4,
  },
  xLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    color: Colors.muted,
    marginTop: 8,
  },
  xLabelSelected: {
    fontFamily: Fonts.bold,
    color: Colors.ink,
  },
  xSub: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.faint,
    marginTop: 1,
  },
});
