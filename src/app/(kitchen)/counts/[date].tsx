import React, { useCallback, useLayoutEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';

import { AppIcon } from '@/components/AppIcon';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { formatWeekdayShortDate, isValidDateString } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

interface EmployeeEntry {
  id: string;
  full_name: string;
}

interface GroupedNames {
  coming: EmployeeEntry[];
  notComing: EmployeeEntry[];
  noReply: EmployeeEntry[];
}

export default function CountDateDetailScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const navigation = useNavigation();
  const mealDate = typeof date === 'string' ? date.slice(0, 10) : '';
  const validDate = isValidDateString(mealDate);

  const [groups, setGroups] = useState<GroupedNames>({
    coming: [],
    notComing: [],
    noReply: [],
  });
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

        const next: GroupedNames = { coming: [], notComing: [], noReply: [] };
        for (const emp of (employeesData ?? []) as EmployeeEntry[]) {
          const choice = bookingMap.get(emp.id);
          if (choice === true) {
            next.coming.push(emp);
          } else if (choice === false) {
            next.notComing.push(emp);
          } else {
            next.noReply.push(emp);
          }
        }
        setGroups(next);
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

  const totalEmployees =
    groups.coming.length + groups.notComing.length + groups.noReply.length;

  if (loading && totalEmployees === 0) {
    return <LoadingView label="Loading staff list..." />;
  }

  if (error && totalEmployees === 0) {
    return <ErrorView message={error} onRetry={() => void loadDetails(false)} />;
  }

  if (totalEmployees === 0) {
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
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadDetails(true)}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }>
      <View style={styles.summaryStrip}>
        <View style={[styles.summaryPill, { backgroundColor: Colors.primaryLight }]}>
          <AppIcon name="check_circle" size={16} color={Colors.primary} />
          <Text style={[styles.summaryText, { color: Colors.primary }]}>
            {groups.coming.length} Coming
          </Text>
        </View>
        <View style={[styles.summaryPill, { backgroundColor: Colors.notComingLight }]}>
          <AppIcon name="cancel" size={16} color={Colors.notComing} />
          <Text style={[styles.summaryText, { color: Colors.notComing }]}>
            {groups.notComing.length} Not coming
          </Text>
        </View>
        <View style={[styles.summaryPill, { backgroundColor: Colors.noReplyLight }]}>
          <AppIcon name="schedule" size={16} color={Colors.noReply} />
          <Text style={[styles.summaryText, { color: Colors.noReply }]}>
            {groups.noReply.length} No reply
          </Text>
        </View>
      </View>

      <GroupSection
        title="Coming"
        icon="check_circle"
        color={Colors.primary}
        entries={groups.coming}
      />

      <GroupSection
        title="Not coming"
        icon="cancel"
        color={Colors.notComing}
        entries={groups.notComing}
      />

      <GroupSection
        title="No reply"
        icon="schedule"
        color={Colors.noReply}
        entries={groups.noReply}
      />
    </ScrollView>
  );
}

function GroupSection({
  title,
  icon,
  color,
  entries,
}: {
  title: string;
  icon: 'check_circle' | 'cancel' | 'schedule';
  color: string;
  entries: EmployeeEntry[];
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppIcon name={icon} size={20} color={color} />
        <Text style={[styles.sectionTitle, { color }]}>
          {title} ({entries.length})
        </Text>
      </View>

      <View style={styles.sectionCard}>
        {entries.length === 0 ? (
          <Text style={styles.noneText}>None</Text>
        ) : (
          entries.map((entry, idx) => (
            <View key={entry.id}>
              {idx > 0 ? <View style={styles.divider} /> : null}
              <Text style={styles.personName}>{entry.full_name}</Text>
            </View>
          ))
        )}
      </View>
    </View>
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
  summaryStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.pill,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  personName: {
    ...Typography.body,
    paddingVertical: Spacing.sm + 4,
  },
  noneText: {
    ...Typography.body,
    color: Colors.secondary,
    paddingVertical: Spacing.sm + 4,
    fontStyle: 'italic',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
});
