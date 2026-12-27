import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { EmptyView, ErrorView, LoadingView, StatusBadge } from '@/components/StateViews';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { formatShortDate, getRelativeDayTag, getWeekdayLong } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { Booking } from '@/lib/types';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

export default function MyDaysScreen() {
  const { session } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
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

  if (loading && bookings.length === 0) {
    return <LoadingView label="Loading your meal history..." />;
  }

  if (error && bookings.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadBookings(false)} />;
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={bookings.length === 0 ? styles.emptyContainer : styles.listContent}
      data={bookings}
      keyExtractor={(item) => item.meal_date}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadBookings(true)}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }
      ListHeaderComponent={
        bookings.length > 0 ? (
          <Text style={styles.headerCaption}>Your last 30 choices, newest first.</Text>
        ) : undefined
      }
      ListEmptyComponent={
        <EmptyView
          icon="calendar_month"
          title="No bookings yet"
          message="Your meal choices will appear here once you respond on the Book tab."
          onRetry={() => void loadBookings(true)}
        />
      }
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item }) => {
        const relativeTag = getRelativeDayTag(item.meal_date);
        return (
          <View style={styles.row}>
            <View style={styles.dateColumn}>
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
            <StatusBadge status={item.is_coming ? 'coming' : 'not_coming'} compact />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  headerCaption: {
    ...Typography.caption,
    marginBottom: Spacing.sm + 4,
  },
  separator: {
    height: Spacing.sm,
  },
  row: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  dateColumn: {
    flex: 1,
    gap: 2,
  },
  weekdayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  weekday: {
    ...Typography.bodyMedium,
    fontSize: 18,
  },
  date: {
    ...Typography.caption,
  },
  tag: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 1,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondary,
  },
});
