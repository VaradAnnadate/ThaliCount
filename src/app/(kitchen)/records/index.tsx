import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Colors, MIN_TOUCH_TARGET, Radius, Spacing, Typography } from '@/constants/theme';
import {
  formatShortDate,
  getDeviceKolkataDateString,
  getFinalTodayFromOpenDates,
  getRecentDates,
  getRelativeDayTag,
  getWeekdayLong,
} from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { DayActual } from '@/lib/types';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

interface RecordRow {
  date: string;
  booked: number;
  served: number | null;
}

interface RowSaveState {
  isSaving: boolean;
  saved: boolean;
  error: string | null;
}

export default function RecordsScreen() {
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saveStates, setSaveStates] = useState<Record<string, RowSaveState>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRecords = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else if (rows.length === 0) {
        setLoading(true);
      }
      setError(null);

      try {
        // Align anchor date with server open_dates() when possible.
        let anchorDate = getDeviceKolkataDateString();
        const { data: openData } = await supabase.rpc('open_dates');
        const openDates = ((openData as string[] | null) ?? [])
          .map((d) => String(d).slice(0, 10))
          .sort();
        const finalToday = getFinalTodayFromOpenDates(openDates);
        if (finalToday) {
          anchorDate = finalToday;
        } else if (openDates.length > 0) {
          anchorDate = openDates[0];
        }

        const dates = getRecentDates(anchorDate, 3);
        const oldest = dates[dates.length - 1];
        const newest = dates[0];

        const [{ data: bookingsData, error: bookErr }, { data: actualsData, error: actErr }] =
          await Promise.all([
            supabase
              .from('bookings')
              .select('meal_date, is_coming')
              .eq('is_coming', true)
              .gte('meal_date', oldest)
              .lte('meal_date', newest),
            supabase
              .from('day_actuals')
              .select('meal_date, served_count, updated_at')
              .gte('meal_date', oldest)
              .lte('meal_date', newest),
          ]);

        if (bookErr) throw new Error(bookErr.message);
        if (actErr) throw new Error(actErr.message);

        const bookedMap = new Map<string, number>();
        for (const b of bookingsData ?? []) {
          const key = String(b.meal_date).slice(0, 10);
          bookedMap.set(key, (bookedMap.get(key) ?? 0) + 1);
        }

        const servedMap = new Map<string, number>();
        const nextDrafts: Record<string, string> = {};
        for (const a of (actualsData ?? []) as DayActual[]) {
          const key = String(a.meal_date).slice(0, 10);
          servedMap.set(key, a.served_count);
          nextDrafts[key] = String(a.served_count);
        }

        const nextRows: RecordRow[] = dates.map((d) => ({
          date: d,
          booked: bookedMap.get(d) ?? 0,
          served: servedMap.has(d) ? (servedMap.get(d) as number) : null,
        }));

        setRows(nextRows);
        setDrafts((prev) => {
          const merged = { ...nextDrafts };
          // Keep user's in-progress edits on refresh if they differ? No, server values on explicit refresh.
          if (!isRefresh) {
            for (const [k, v] of Object.entries(prev)) {
              if (v !== '' && !(k in merged)) {
                merged[k] = v;
              }
            }
          }
          return merged;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load records.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [rows.length]
  );

  useRefetchOnFocusAndForeground(() => loadRecords(false));

  const handleSave = async (mealDate: string) => {
    const raw = (drafts[mealDate] ?? '').trim();
    if (!/^\d+$/.test(raw)) {
      setSaveStates((prev) => ({
        ...prev,
        [mealDate]: {
          isSaving: false,
          saved: false,
          error: 'Enter a whole number (0 or higher).',
        },
      }));
      return;
    }

    const servedCount = Number(raw);
    if (!Number.isSafeInteger(servedCount) || servedCount < 0) {
      setSaveStates((prev) => ({
        ...prev,
        [mealDate]: {
          isSaving: false,
          saved: false,
          error: 'Served count must be 0 or higher.',
        },
      }));
      return;
    }

    setSaveStates((prev) => ({
      ...prev,
      [mealDate]: { isSaving: true, saved: false, error: null },
    }));

    const { error: saveError } = await supabase
      .from('day_actuals')
      .upsert(
        {
          meal_date: mealDate,
          served_count: servedCount,
        },
        { onConflict: 'meal_date' }
      );

    if (saveError) {
      setSaveStates((prev) => ({
        ...prev,
        [mealDate]: { isSaving: false, saved: false, error: saveError.message },
      }));
      return;
    }

    setRows((prev) =>
      prev.map((row) =>
        row.date === mealDate ? { ...row, served: servedCount } : row
      )
    );
    setSaveStates((prev) => ({
      ...prev,
      [mealDate]: { isSaving: false, saved: true, error: null },
    }));
  };

  if (loading && rows.length === 0) {
    return <LoadingView label="Loading last 3 days..." />;
  }

  if (error && rows.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadRecords(false)} />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <FlatList
        style={styles.container}
        contentContainerStyle={rows.length === 0 ? styles.emptyContainer : styles.listContent}
        keyboardShouldPersistTaps="handled"
        data={rows}
        keyExtractor={(item) => item.date}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadRecords(true)}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <Text style={styles.subtitle}>
            Last 3 days: booked vs plates actually served.
          </Text>
        }
        ListEmptyComponent={
          <EmptyView
            icon="fact_check"
            title="No records yet"
            message="Pull to refresh to load the last 3 days."
            onRetry={() => void loadRecords(true)}
          />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          const draft = drafts[item.date] ?? '';
          const state = saveStates[item.date];
          const relativeTag = getRelativeDayTag(item.date);
          const diff = item.served !== null ? item.served - item.booked : null;

          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.dateCol}>
                  <View style={styles.titleRow}>
                    <Text style={styles.weekday}>{getWeekdayLong(item.date)}</Text>
                    {relativeTag ? (
                      <Text style={styles.relativeTag}>· {relativeTag}</Text>
                    ) : null}
                  </View>
                  <Text style={styles.dateText}>{formatShortDate(item.date)}</Text>
                </View>

                {diff !== null ? <DifferenceBadge diff={diff} /> : null}
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Booked</Text>
                  <Text style={styles.statValue}>{item.booked}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Served</Text>
                  <Text style={styles.statValue}>
                    {item.served !== null ? item.served : '—'}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Difference</Text>
                  <Text style={styles.statValue}>
                    {diff === null ? '—' : diff > 0 ? `+${diff}` : String(diff)}
                  </Text>
                </View>
              </View>

              <View style={styles.inputRow}>
                <TextInput
                  value={draft}
                  onChangeText={(text) => {
                    const digits = text.replace(/[^0-9]/g, '');
                    setDrafts((prev) => ({ ...prev, [item.date]: digits }));
                    if (state?.saved || state?.error) {
                      setSaveStates((prev) => ({
                        ...prev,
                        [item.date]: { isSaving: false, saved: false, error: null },
                      }));
                    }
                  }}
                  placeholder="Plates served"
                  placeholderTextColor={Colors.secondary}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  editable={!state?.isSaving}
                  onSubmitEditing={() => void handleSave(item.date)}
                  style={styles.input}
                />
                <Pressable
                  accessibilityRole="button"
                  disabled={state?.isSaving}
                  onPress={() => void handleSave(item.date)}
                  style={({ pressed }) => [
                    styles.saveButton,
                    pressed && styles.savePressed,
                    state?.isSaving && styles.disabled,
                  ]}>
                  {state?.isSaving ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.saveButtonText}>Save</Text>
                  )}
                </Pressable>
              </View>

              {state?.saved ? (
                <View style={styles.feedbackRow}>
                  <AppIcon name="check" size={16} color={Colors.primary} />
                  <Text style={styles.savedText}>Saved</Text>
                </View>
              ) : state?.error ? (
                <View style={styles.feedbackRow}>
                  <AppIcon name="error_outline" size={16} color={Colors.notComing} />
                  <Text style={styles.errorText}>{state.error}</Text>
                </View>
              ) : null}
            </View>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

function DifferenceBadge({ diff }: { diff: number }) {
  if (diff === 0) {
    return (
      <View style={[styles.diffBadge, { backgroundColor: Colors.primaryLight }]}>
        <AppIcon name="check_circle" size={14} color={Colors.primary} />
        <Text style={[styles.diffText, { color: Colors.primary }]}>Exact</Text>
      </View>
    );
  }
  if (diff > 0) {
    return (
      <View style={[styles.diffBadge, { backgroundColor: Colors.noReplyLight }]}>
        <AppIcon name="warning" size={14} color={Colors.noReply} />
        <Text style={[styles.diffText, { color: Colors.noReply }]}>+{diff} extra</Text>
      </View>
    );
  }
  return (
    <View style={[styles.diffBadge, { backgroundColor: Colors.notComingLight }]}>
      <AppIcon name="info" size={14} color={Colors.notComing} />
      <Text style={[styles.diffText, { color: Colors.notComing }]}>
        {Math.abs(diff)} less
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
  subtitle: {
    ...Typography.caption,
    marginBottom: Spacing.sm + 4,
  },
  separator: {
    height: Spacing.sm + 4,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm + 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  dateCol: {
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
    fontSize: 15,
    fontWeight: '500',
    color: Colors.secondary,
  },
  dateText: {
    ...Typography.caption,
  },
  diffBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  diffText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm + 2,
    gap: 2,
  },
  statLabel: {
    fontSize: 13,
    color: Colors.secondary,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    color: Colors.text,
  },
  saveButton: {
    minWidth: 96,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  savePressed: {
    backgroundColor: Colors.primaryPressed,
  },
  disabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  savedText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: Colors.notComing,
    fontWeight: '500',
  },
});
