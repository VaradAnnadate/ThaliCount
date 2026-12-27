import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { AndroidSymbol } from 'expo-symbols';

import { AppIcon } from '@/components/AppIcon';
import { Colors, MIN_TOUCH_TARGET, Radius, Spacing, Typography } from '@/constants/theme';
import type { BookingStatus } from '@/lib/types';

export function LoadingView({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={styles.stateText}>{label}</Text>
    </View>
  );
}

export function EmptyView({
  icon = 'inbox',
  title,
  message,
  onRetry,
  retryLabel = 'Refresh',
}: {
  icon?: AndroidSymbol;
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <View style={styles.center}>
      <View style={styles.iconCircle}>
        <AppIcon name={icon} size={28} color={Colors.secondary} />
      </View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}>
          <AppIcon name="refresh" size={18} color={Colors.white} />
          <Text style={styles.retryButtonText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ErrorView({
  title = 'Could not load data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.center}>
      <View style={[styles.iconCircle, styles.errorCircle]}>
        <AppIcon name="error_outline" size={28} color={Colors.notComing} />
      </View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}>
        <AppIcon name="refresh" size={18} color={Colors.white} />
        <Text style={styles.retryButtonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const STATUS_META: Record<
  BookingStatus,
  { label: string; icon: AndroidSymbol; color: string; backgroundColor: string }
> = {
  coming: {
    label: 'Coming',
    icon: 'check_circle',
    color: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  not_coming: {
    label: 'Not coming',
    icon: 'cancel',
    color: Colors.notComing,
    backgroundColor: Colors.notComingLight,
  },
  no_reply: {
    label: 'No reply',
    icon: 'schedule',
    color: Colors.noReply,
    backgroundColor: Colors.noReplyLight,
  },
};

export function StatusBadge({ status, compact = false }: { status: BookingStatus; compact?: boolean }) {
  const meta = STATUS_META[status];
  return (
    <View
      accessibilityLabel={meta.label}
      style={[
        styles.badge,
        { backgroundColor: meta.backgroundColor },
        compact && styles.badgeCompact,
      ]}>
      <AppIcon name={meta.icon} size={compact ? 16 : 18} color={meta.color} />
      <Text style={[styles.badgeText, { color: meta.color }, compact && styles.badgeTextCompact]}>
        {meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: Spacing.sm,
    backgroundColor: Colors.background,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  errorCircle: {
    backgroundColor: Colors.notComingLight,
    borderColor: Colors.dangerBorder,
  },
  stateTitle: {
    ...Typography.day,
    textAlign: 'center',
  },
  stateText: {
    ...Typography.body,
    color: Colors.secondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  retryButton: {
    marginTop: Spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  retryButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
  },
  badgeCompact: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs,
  },
  badgeText: {
    fontSize: 15,
    fontWeight: '600',
  },
  badgeTextCompact: {
    fontSize: 14,
  },
});
