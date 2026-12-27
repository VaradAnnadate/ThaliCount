import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { AppIcon } from '@/components/AppIcon';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import {
  formatLockLabel,
  formatShortDate,
  getFinalTodayFromOpenDates,
  getRelativeDayTag,
  getWeekdayLong,
} from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { DaySummary } from '@/lib/types';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

interface CountCardItem {
  date: string;
  isFinal: boolean;
  summary: DaySummary;
}

function normalizeSummary(raw: unknown): DaySummary {
  const row = Array.isArray(raw) ? raw[0] : raw;
  const obj = (row ?? {}) as Partial<DaySummary>;
  return {
    coming: Number(obj.coming ?? 0),
    not_coming: Number(obj.not_coming ?? 0),
    no_reply: Number(obj.no_reply ?? 0),
  };
}

export default function CountsScreen() {
  const [cards, setCards] = useState<CountCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCounts = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else if (cards.length === 0) {
        setLoading(true);
      }
      setError(null);

      try {
        const { data: openData, error: openError } = await supabase.rpc('open_dates');
        if (openError) {
          throw new Error(openError.message);
        }

        const openDates = ((openData as string[] | null) ?? [])
          .map((d) => String(d).slice(0, 10))
          .sort();

        const finalToday = getFinalTodayFromOpenDates(openDates);
        const targets: { date: string; isFinal: boolean }[] = [];

        if (finalToday) {
          targets.push({ date: finalToday, isFinal: true });
        }
        for (const d of openDates) {
          targets.push({ date: d, isFinal: false });
        }

        const results = await Promise.all(
          targets.map(async (target) => {
            const { data, error: sumError } = await supabase.rpc('day_summary', {
              p_date: target.date,
            });
            if (sumError) {
              throw new Error(sumError.message);
            }
            return {
              date: target.date,
              isFinal: target.isFinal,
              summary: normalizeSummary(data),
            };
          })
        );

        setCards(results);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load meal counts.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cards.length]
  );

  useRefetchOnFocusAndForeground(() => loadCounts(false));

  if (loading && cards.length === 0) {
    return <LoadingView label="Loading kitchen counts..." />;
  }

  if (error && cards.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadCounts(false)} />;
  }

  if (cards.length === 0) {
    return (
      <EmptyView
        icon="analytics"
        title="No counts available"
        message="Meal counts for open days will appear here."
        onRetry={() => void loadCounts(true)}
      />
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadCounts(true)}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }>
      <Text style={styles.subtitle}>
        Tap a day to see names grouped by Coming, Not coming, and No reply.
      </Text>

      {error ? (
        <View style={styles.inlineErrorBanner}>
          <AppIcon name="error_outline" size={18} color={Colors.notComing} />
          <Text style={styles.inlineErrorText}>{error}</Text>
        </View>
      ) : null}

      {cards.map(({ date, isFinal, summary }) => {
        const relativeTag = getRelativeDayTag(date);
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/(kitchen)/counts/[date]',
                params: { date },
              })
            }
            style={({ pressed }) => [
              styles.card,
              isFinal && styles.finalCard,
              pressed && styles.cardPressed,
            ]}>
            <View style={styles.cardHeader}>
              <View style={styles.dateWrap}>
                <View style={styles.titleRow}>
                  <Text style={styles.weekday}>{getWeekdayLong(date)}</Text>
                  {relativeTag ? (
                    <Text style={styles.relativeTag}>· {relativeTag}</Text>
                  ) : null}
                </View>
                <Text style={styles.dateText}>
                  {formatShortDate(date)} ·{' '}
                  {isFinal ? 'Locked at 7:00 AM IST' : formatLockLabel(date)}
                </Text>
              </View>

              <View style={[styles.statusChip, isFinal ? styles.finalChip : styles.openChip]}>
                <AppIcon
                  name={isFinal ? 'lock' : 'schedule'}
                  size={14}
                  color={isFinal ? Colors.text : Colors.primary}
                />
                <Text
                  style={[
                    styles.statusChipText,
                    { color: isFinal ? Colors.text : Colors.primary },
                  ]}>
                  {isFinal ? 'Final' : 'Open'}
                </Text>
              </View>
            </View>

            <View style={styles.mainCountRow}>
              <View style={styles.comingBlock}>
                <Text style={styles.bigCount}>{summary.coming}</Text>
                <View style={styles.comingLabelRow}>
                  <AppIcon name="check_circle" size={20} color={Colors.primary} />
                  <Text style={styles.comingLabel}>Coming</Text>
                </View>
              </View>

              <View style={styles.chevronWrap}>
                <AppIcon name="chevron_right" size={24} color={Colors.secondary} />
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.breakdownRow}>
              <View style={styles.breakdownItem}>
                <AppIcon name="cancel" size={18} color={Colors.notComing} />
                <Text style={styles.breakdownCount}>{summary.not_coming}</Text>
                <Text style={[styles.breakdownLabel, { color: Colors.notComing }]}>
                  Not coming
                </Text>
              </View>

              <View style={styles.breakdownDivider} />

              <View style={styles.breakdownItem}>
                <AppIcon name="schedule" size={18} color={Colors.noReply} />
                <Text style={styles.breakdownCount}>{summary.no_reply}</Text>
                <Text style={[styles.breakdownLabel, { color: Colors.noReply }]}>
                  No reply
                </Text>
              </View>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  subtitle: {
    ...Typography.caption,
  },
  inlineErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.notComingLight,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: 14,
    color: Colors.notComing,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  finalCard: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  cardPressed: {
    opacity: 0.9,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  dateWrap: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  weekday: {
    ...Typography.day,
  },
  relativeTag: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.secondary,
  },
  dateText: {
    ...Typography.caption,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  finalChip: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  openChip: {
    backgroundColor: Colors.primaryLight,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mainCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  comingBlock: {
    gap: Spacing.xs,
  },
  bigCount: {
    ...Typography.kitchenCount,
  },
  comingLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  comingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
  },
  chevronWrap: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breakdownItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  breakdownDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.sm,
  },
  breakdownCount: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  breakdownLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
});
