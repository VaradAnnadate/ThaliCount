import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Card } from '@/components/ui/Card';
import { CountUp } from '@/components/ui/CountUp';
import { Colors, Fonts, Spacing, Typography } from '@/constants/theme';

export interface StatTileProps {
  title: string;
  value: number;
  variant?: 'default' | 'ink' | 'muted';
  hero?: boolean;
  subtitle?: string;
  dotColor?: string;
  rightSlot?: React.ReactNode;
  footer?: React.ReactNode;
  delayIndex?: number;
  style?: StyleProp<ViewStyle>;
}

export function StatTile({
  title,
  value,
  variant = 'default',
  hero = false,
  subtitle,
  dotColor,
  rightSlot,
  footer,
  delayIndex = 0,
  style,
}: StatTileProps) {
  const isInk = variant === 'ink';

  return (
    <Card
      variant={variant}
      delayIndex={delayIndex}
      style={[hero && styles.heroCard, style]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
          <Text
            numberOfLines={1}
            style={[
              Typography.cardTitle,
              { color: isInk ? Colors.onInkMuted : Colors.muted },
            ]}>
            {title}
          </Text>
        </View>
        {rightSlot}
      </View>

      <CountUp
        value={value}
        delay={delayIndex * 60 + 80}
        style={[
          hero ? Typography.heroNumber : Typography.bigNumber,
          { color: isInk ? Colors.onInk : Colors.ink },
          styles.number,
        ]}
      />

      {subtitle ? (
        <Text
          style={[
            styles.subtitle,
            { color: isInk ? Colors.onInkMuted : Colors.faint },
          ]}>
          {subtitle}
        </Text>
      ) : null}

      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexShrink: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  number: {
    marginTop: Spacing.sm,
  },
  subtitle: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    lineHeight: 16,
    marginTop: Spacing.xs,
  },
  footer: {
    marginTop: Spacing.md,
  },
});
