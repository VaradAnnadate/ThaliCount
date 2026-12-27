import React, { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';

import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import {
  Card,
  CardHairline,
  SegmentedControl,
  StatusDot,
  type SegmentItem,
} from '@/components/ui';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { formatWeekdayShortDate, isValidDateString } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { BookingStatus } from '@/lib/types';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

interface StaffRow {
  id: string;
  full_name: string;
  status: BookingStatus;
}

type StatusFilter = 'all' | BookingStatus;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_BG: Record<BookingStatus, { bg: string; fg: string }> = {
  coming: { bg: Colors.comingBg, fg: Colors.coming },
  not_coming: { bg: Colors.notComingBg, fg: Colors.notComing },
  no_reply: { bg: Colors.noReplyBg, fg: Colors.noReply },
};

export default function CountDateDetailScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const navigation = useNavigation();
  const mealDate = typeof date === 'string' ? date.slice(0, 10) : '';
  const validDate = isValidDateString(mealDate);

  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    if (validDate) {
      navigation.setOptions({ title: formatWeekdayShortDate(mealDate) });
    }
  }, [mealDate, navigation, validDate]);

  const loadDetails = useCallback(
    async (isRefresh = false) => {
      if (!validDate) {
        setError('Invalid date selected.');
        setLoading(false);
        return;
      }
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [{ data: employeesData, error: empError }, { data: bookingsData, error: bookError }] =
          await Promise.all([
            supabase
              .from('profiles')
              .select('id, full_name')
              .eq('role', 'employee')
              .order('full_name', { ascending: true }),
            supabase
              .from('bookings')
              .select('user_id, is_coming')
              .eq('meal_date', mealDate),
          ]);

        if (empError) throw new Error(empError.message);
        if (bookError) throw new Error(bookError.message);

        const bookingMap = new Map<string, boolean>();
        for (const row of bookingsData ?? []) {
          bookingMap.set(row.user_id as string, Boolean(row.is_coming));
        }

        const rows: StaffRow[] = (employeesData ?? []).map((emp) => {
          const choice = bookingMap.get(emp.id as string);
          const status: BookingStatus =
            choice === true ? 'coming' : choice === false ? 'not_coming' : 'no_reply';
          return {
            id: emp.id as string,
            full_name: emp.full_name as string,
            status,
          };
        });

        // Sort Coming → Not coming → No reply, keeping alphabetical inside each group.
        const order: Record<BookingStatus, number> = {
          coming: 0,
          not_coming: 1,
          no_reply: 2,
        };
        rows.sort((a, b) => order[a.status] - order[b.status] || a.full_name.localeCompare(b.full_name));

        setStaff(rows);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load responses.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mealDate, validDate]
  );

  useRefetchOnFocusAndForeground(() => loadDetails(false));

  const counts = useMemo(() => {
    let coming = 0;
    let notComing = 0;
    let noReply = 0;
    for (const row of staff) {
      if (row.status === 'coming') coming += 1;
      else if (row.status === 'not_coming') notComing += 1;
      else noReply += 1;
    }
    return { all: staff.length, coming, notComing, noReply };
  }, [staff]);

  const segments: SegmentItem<StatusFilter>[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: counts.all },
      { id: 'coming', label: 'Yes', count: counts.coming },
      { id: 'not_coming', label: 'No', count: counts.notComing },
      { id: 'no_reply', label: 'Wait', count: counts.noReply },
    ],
    [counts.all, counts.coming, counts.noReply, counts.notComing]
  );

  const visible = useMemo(
    () => (filter === 'all' ? staff : staff.filter((s) => s.status === filter)),
    [filter, staff]
  );

  if (loading && staff.length === 0) {
    return <LoadingView label="Loading staff list..." />;
  }

  if (error && staff.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadDetails(false)} />;
  }

  if (staff.length === 0) {
    return (
      <EmptyView
        icon="groups"
        title="No employees found"
        message="Add employee accounts in Supabase to see responses here."
        onRetry={() => void loadDetails(true)}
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
          onRefresh={() => void loadDetails(true)}
          colors={[Colors.ink]}
          tintColor={Colors.ink}
        />
      }>
      <SegmentedControl
        items={segments}
        value={filter}
        onChange={setFilter}
        size="compact"
        accessibilityLabel="Filter staff by status"
      />

      <Card delayIndex={1} padded={false} style={styles.listCard}>
        {visible.length === 0 ? (
          <View style={styles.emptyFilter}>
            <Text style={styles.emptyFilterText}>No staff in this group.</Text>
          </View>
        ) : (
          visible.map((person, idx) => {
            const avatarTone = AVATAR_BG[person.status];
            return (
              <View key={person.id}>
                {idx > 0 ? (
                  <View style={styles.dividerInset}>
                    <CardHairline />
                  </View>
                ) : null}
                <View style={styles.row}>
                  <View style={[styles.avatar, { backgroundColor: avatarTone.bg }]}>
                    <Text style={[styles.avatarText, { color: avatarTone.fg }]}>
                      {getInitials(person.full_name)}
                    </Text>
                  </View>
                  <Text numberOfLines={1} style={styles.name}>
                    {person.full_name}
                  </Text>
                  <StatusDot status={person.status} />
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
  listCard: {
    paddingVertical: Spacing.sm,
  },
  dividerInset: {
    paddingHorizontal: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    minHeight: 64,
    paddingVertical: Spacing.sm + 4,
    gap: Spacing.sm + 4,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Fonts.bold,
    fontSize: 13.5,
  },
  name: {
    flex: 1,
    ...Typography.cardTitle,
    fontSize: 15.5,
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
