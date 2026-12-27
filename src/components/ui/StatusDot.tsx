import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import type { BookingStatus } from '@/lib/types';

export interface StatusDotProps {
  status: BookingStatus;
  label?: string;
  pill?: boolean;
  style?: StyleProp<ViewStyle>;
}

const META: Record<BookingStatus, { label: string; dot: string; bg: string }> = {
  coming: {
    label: 'Coming',
    dot: Colors.coming,
    bg: Colors.comingBg,
  },
  not_coming: {
    label: 'Not coming',
    dot: Colors.notComing,
    bg: Colors.notComingBg,
  },
  no_reply: {
    label: 'No reply',
    dot: Colors.noReply,
    bg: Colors.noReplyBg,
  },
};

/**
 * Always displays both a coloured dot AND text — never colour alone.
 */
export function StatusDot({ status, label, pill = true, style }: StatusDotProps) {
  const m = META[status];
  const text = label ?? m.label;

  return (
    <View
      accessibilityLabel={text}
      style={[
        styles.row,
        pill && [styles.pill, { backgroundColor: m.bg }],
        style,
      ]}>
      <View style={[styles.dot, { backgroundColor: m.dot }]} />
      <Text
        numberOfLines={1}
        style={[styles.label, { color: m.dot }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xs + 2,
  },
  pill: {
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    lineHeight: 16,
  },
});

export const STATUS_COLORS = {
  coming: Colors.coming,
  not_coming: Colors.notComing,
  no_reply: Colors.noReply,
} as const;

export function getStatusLabel(status: BookingStatus): string {
  return META[status].label;
}
