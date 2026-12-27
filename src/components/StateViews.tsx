import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AndroidSymbol } from 'expo-symbols';

import { AppIcon } from '@/components/AppIcon';
import { Card } from '@/components/ui/Card';
import { PillButton } from '@/components/ui/PillButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusDot } from '@/components/ui/StatusDot';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import type { BookingStatus } from '@/lib/types';

export function LoadingView({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={styles.skeletonWrap} accessibilityLabel={label}>
      <Skeleton width="46%" height={14} radius={Radius.pill} />
      <Card style={styles.skeletonCard}>
        <Skeleton width="38%" height={14} radius={Radius.pill} />
        <Skeleton width="52%" height={40} radius={Radius.inner} />
        <Skeleton width="100%" height={48} radius={Radius.pill} />
      </Card>
      <Card style={styles.skeletonCard}>
        <Skeleton width="42%" height={14} radius={Radius.pill} />
        <Skeleton width="66%" height={24} radius={Radius.inner} />
        <Skeleton width="100%" height={48} radius={Radius.pill} />
      </Card>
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
      <Card style={styles.stateCard}>
        <View style={styles.iconCircle}>
          <AppIcon name={icon} size={26} color={Colors.ink} />
        </View>
        <Text style={styles.stateTitle}>{title}</Text>
        <Text style={styles.stateText}>{message}</Text>
        {onRetry ? (
          <PillButton
            label={retryLabel}
            icon="refresh"
            onPress={onRetry}
            style={styles.stateButton}
          />
        ) : null}
      </Card>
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
      <Card style={styles.stateCard}>
        <View style={[styles.iconCircle, styles.errorCircle]}>
          <AppIcon name="error_outline" size={26} color={Colors.notComing} />
        </View>
        <Text style={styles.stateTitle}>{title}</Text>
        <Text style={styles.stateText}>{message}</Text>
        <PillButton
          label="Try again"
          icon="refresh"
          onPress={onRetry}
          style={styles.stateButton}
        />
      </Card>
    </View>
  );
}

export function StatusBadge({ status }: { status: BookingStatus; compact?: boolean }) {
  return <StatusDot status={status} pill />;
}

const styles = StyleSheet.create({
  skeletonWrap: {
    flex: 1,
    padding: Spacing.md,
    gap: Spacing.gap,
    backgroundColor: Colors.background,
  },
  skeletonCard: {
    gap: Spacing.gap,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.background,
  },
  stateCard: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.inner,
    backgroundColor: Colors.well,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  errorCircle: {
    backgroundColor: Colors.notComingBg,
  },
  stateTitle: {
    ...Typography.day,
    textAlign: 'center',
  },
  stateText: {
    fontFamily: Fonts.medium,
    fontSize: 14.5,
    lineHeight: 20,
    color: Colors.faint,
    textAlign: 'center',
    maxWidth: 300,
  },
  stateButton: {
    marginTop: Spacing.sm,
  },
});
