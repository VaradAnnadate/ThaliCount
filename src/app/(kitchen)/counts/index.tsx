import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import {
  Card,
  Donut,
  PillButton,
  SegmentedControl,
  SemiGauge,
  StatTile,
  type DonutSegment,
  type SegmentItem,
} from '@/components/ui';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import {
  formatLockLabel,
  formatShortDate,
  getFinalTodayFromOpenDates,
  getWeekdayLong,
  getWeekdayShort,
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
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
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
        setSelectedDate((prev) => {
          if (prev && results.some((r) => r.date === prev)) return prev;
          return results[0]?.date ?? null;
        });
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

  const daySegments: SegmentItem<string>[] = useMemo(
    () =>
      cards.map((c) => ({
        id: c.date,
        label: c.isFinal
          ? `Final · ${getWeekdayShort(c.date)}`
          : `${getWeekdayShort(c.date)} ${formatShortDate(c.date).split(' ')[0]}`,
      })),
    [cards]
  );

  const active = useMemo(
    () => cards.find((c) => c.date === selectedDate) ?? cards[0] ?? null,
    [cards, selectedDate]
  );

  if (loading && cards.length === 0) {
    return <LoadingView label="Loading kitchen counts..." />;
  }

  if (error && cards.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadCounts(false)} />;
  }

  if (!active) {
    return (
      <EmptyView
        icon="analytics"
        title="No counts available"
        message="Meal counts for open days will appear here."
        onRetry={() => void loadCounts(true)}
      />
    );
  }

  const { summary, isFinal, date } = active;
  const totalStaff = summary.coming + summary.not_coming + summary.no_reply;
  const repliedCount = summary.coming + summary.not_coming;

  const donutSegments: DonutSegment[] = [
    { id: 'coming', label: 'Coming', value: summary.coming, color: Colors.coming },
    { id: 'not_coming', label: 'Not coming', value: summary.not_coming, color: Colors.notComing },
    { id: 'no_reply', label: 'No reply', value: summary.no_reply, color: Colors.noReply },
  ];

  const openNamesList = () => {
    router.push({
      pathname: '/(kitchen)/counts/[date]',
      params: { date },
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadCounts(true)}
          colors={[Colors.ink]}
          tintColor={Colors.ink}
        />
      }>
      {cards.length > 1 ? (
        <SegmentedControl
          items={daySegments}
          value={date}
          onChange={setSelectedDate}
          accessibilityLabel="Select meal date"
        />
      ) : null}

      <View style={styles.sectionHeader}>
        <View style={styles.metaRow}>
          <Text style={styles.dayHeading}>
            {getWeekdayLong(date)}, {formatShortDate(date)}
          </Text>
          <View style={[styles.statusChip, isFinal ? styles.finalChip : styles.openChip]}>
            <View
              style={[
                styles.chipDot,
                { backgroundColor: isFinal ? Colors.ink : Colors.coming },
              ]}
            />
            <Text style={styles.statusChipText}>
              {isFinal ? 'Final' : 'Open'}
            </Text>
          </View>
        </View>
        <Text style={styles.lockHint}>
          {isFinal ? 'Locked today at 7:00 AM IST' : formatLockLabel(date)}
        </Text>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      ) : null}

      {/* Hero black ink tile: Coming count */}
      <StatTile
        key={`hero-${date}`}
        variant="ink"
        hero
        title="Coming"
        dotColor="#5AD1AB"
        value={summary.coming}
        subtitle={`out of ${totalStaff} staff · no reply is not counted`}
        delayIndex={0}
        footer={
          <PillButton
            label="View staff names"
            variant="surface"
            rightIcon="chevron_right"
            onPress={openNamesList}
            fullWidth
          />
        }
      />

      {/* Secondary small tiles */}
      <View style={styles.tileRow}>
        <StatTile
          key={`nc-${date}`}
          title="Not coming"
          dotColor={Colors.notComing}
          value={summary.not_coming}
          subtitle="Opted out"
          delayIndex={1}
          style={styles.halfTile}
        />
        <StatTile
          key={`nr-${date}`}
          title="No reply"
          dotColor={Colors.noReply}
          value={summary.no_reply}
          subtitle="Pending"
          delayIndex={2}
          style={styles.halfTile}
        />
      </View>

      <Text style={styles.sectionEyebrow}>Response overview</Text>

      {/* Semi-circle tick gauge on ink card */}
      <Card variant="ink" delayIndex={3} style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitleInk}>Replies received</Text>
          <Text style={styles.chartMetaInk}>
            {totalStaff > 0 ? `${Math.round((repliedCount / totalStaff) * 100)}%` : '0%'}
          </Text>
        </View>
        <SemiGauge
          key={`gauge-${date}`}
          value={repliedCount}
          total={totalStaff}
          variant="ink"
        />
      </Card>

      {/* Donut breakdown of the three statuses */}
      <Card delayIndex={4} style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>Response split</Text>
          <Text style={styles.chartMeta}>{totalStaff} staff</Text>
        </View>
        <Donut key={`donut-${date}`} segments={donutSegments} />
      </Card>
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
    paddingBottom: Spacing.lg,
  },
  sectionHeader: {
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  dayHeading: {
    ...Typography.day,
    flexShrink: 1,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  finalChip: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.rim,
  },
  openChip: {
    backgroundColor: Colors.comingBg,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
  },
  statusChipText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.ink,
  },
  lockHint: {
    ...Typography.label,
  },
  sectionEyebrow: {
    ...Typography.sectionLabel,
    marginTop: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  errorCard: {
    backgroundColor: Colors.notComingBg,
    borderColor: 'rgba(177, 65, 42, 0.2)',
  },
  errorText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.notComing,
  },
  tileRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  halfTile: {
    flex: 1,
    padding: Spacing.md,
  },
  chartCard: {
    gap: Spacing.md,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chartTitle: {
    ...Typography.cardTitle,
  },
  chartTitleInk: {
    ...Typography.cardTitle,
    color: Colors.onInk,
  },
  chartMeta: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.faint,
    fontVariant: ['tabular-nums'],
  },
  chartMetaInk: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.onInkMuted,
    fontVariant: ['tabular-nums'],
  },
});
