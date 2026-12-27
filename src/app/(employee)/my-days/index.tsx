import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import {
  Card,
  CardHairline,
  SegmentedControl,
  StatusDot,
  type SegmentItem,
} from '@/components/ui';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { formatShortDate, getRelativeDayTag, getWeekdayLong } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { Booking } from '@/lib/types';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

type FilterMode = 'all' | 'coming' | 'not_coming';

export default function MyDaysScreen() {
  const { session } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(
    async (isRefresh = false) => {
      if (!session?.user) return;
      if (isRefresh) {
        setRefreshing(true);
      } else if (bookings.length === 0) {
        setLoading(true);
      }
      setError(null);

      try {
        const { data, error: queryError } = await supabase
          .from('bookings')
          .select('user_id, meal_date, is_coming, updated_at')
          .eq('user_id', session.user.id)
          .order('meal_date', { ascending: false })
          .limit(30);

        if (queryError) {
          throw new Error(queryError.message);
        }

        const rows = ((data ?? []) as Booking[]).map((row) => ({
          ...row,
          meal_date: String(row.meal_date).slice(0, 10),
        }));
        setBookings(rows);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load your bookings.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [bookings.length, session?.user]
  );

  useRefetchOnFocusAndForeground(() => loadBookings(false));

  const counts = useMemo(() => {
    let coming = 0;
    let notComing = 0;
    for (const b of bookings) {
      if (b.is_coming) coming += 1;
      else notComing += 1;
    }
    return { all: bookings.length, coming, notComing };
  }, [bookings]);

  const segments: SegmentItem<FilterMode>[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: counts.all },
      { id: 'coming', label: 'Coming', count: counts.coming },
      { id: 'not_coming', label: 'Not coming', count: counts.notComing },
    ],
    [counts.all, counts.coming, counts.notComing]
  );

  const filtered = useMemo(() => {
    if (filter === 'coming') return bookings.filter((b) => b.is_coming);
    if (filter === 'not_coming') return bookings.filter((b) => !b.is_coming);
    return bookings;
  }, [bookings, filter]);

  if (loading && bookings.length === 0) {
    return <LoadingView label="Loading your meal history..." />;
  }

  if (error && bookings.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadBookings(false)} />;
  }

  if (bookings.length === 0) {
    return (
      <EmptyView
        icon="calendar_month"
        title="No bookings yet"
        message="Your meal choices will appear here once you respond on the Book tab."
        onRetry={() => void loadBookings(true)}
      />
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadBookings(true)}
          colors={[Colors.ink]}
          tintColor={Colors.ink}
        />
      }>
      <Text style={styles.sectionEyebrow}>History · last 30 choices</Text>

      <SegmentedControl
        items={segments}
        value={filter}
        onChange={setFilter}
        accessibilityLabel="Filter bookings by status"
      />

      <Card delayIndex={1} padded={false} style={styles.listCard}>
        {filtered.length === 0 ? (
          <View style={styles.emptyFilter}>
            <Text style={styles.emptyFilterText}>
              No {filter === 'coming' ? 'Coming' : 'Not coming'} days in your history.
            </Text>
          </View>
        ) : (
          filtered.map((item, index) => {
            const relativeTag = getRelativeDayTag(item.meal_date);
            return (
              <View key={item.meal_date}>
                {index > 0 ? (
                  <View style={styles.dividerInset}>
                    <CardHairline />
                  </View>
                ) : null}
                <View style={styles.row}>
                  <View style={styles.dateCol}>
                    <View style={styles.weekdayRow}>
                      <Text style={styles.weekday}>{getWeekdayLong(item.meal_date)}</Text>
                      {relativeTag ? (
                        <View style={styles.tag}>
                          <Text style={styles.tagText}>{relativeTag}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.date}>{formatShortDate(item.meal_date)}</Text>
                  </View>
                  <StatusDot status={item.is_coming ? 'coming' : 'not_coming'} />
                </View>
              </View>
            );
          })
        )}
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
  sectionEyebrow: {
    ...Typography.sectionLabel,
    marginLeft: Spacing.xs,
  },
  listCard: {
    paddingVertical: Spacing.sm,
  },
  dividerInset: {
    paddingHorizontal: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    minHeight: 64,
    paddingVertical: Spacing.sm + 4,
    gap: Spacing.sm,
  },
  dateCol: {
    flex: 1,
    gap: 2,
  },
  weekdayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  weekday: {
    ...Typography.cardTitle,
    fontSize: 16,
  },
  date: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.faint,
  },
  tag: {
    backgroundColor: Colors.well,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.muted,
  },
  emptyFilter: {
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyFilterText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.faint,
  },
});
