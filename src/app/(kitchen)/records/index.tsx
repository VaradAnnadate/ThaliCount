import React, { useCallback, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import {
  CapsuleBarChart,
  Card,
  CardHairline,
  PillButton,
  Toast,
  type CapsuleBarDatum,
} from '@/components/ui';
import { Colors, Fonts, MIN_TOUCH_TARGET, Radius, Spacing, Typography } from '@/constants/theme';
import {
  formatShortDate,
  getDeviceKolkataDateString,
  getFinalTodayFromOpenDates,
  getRecentDates,
  getRelativeDayTag,
  getWeekdayLong,
  getWeekdayShort,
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
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saveStates, setSaveStates] = useState<Record<string, RowSaveState>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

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

        // Keeping the user's custom 3-day range (do not change queries).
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
        setSelectedDate((prev) => {
          if (prev && nextRows.some((r) => r.date === prev)) return prev;
          return nextRows[0]?.date ?? null;
        });
        setDrafts((prev) => {
          const merged = { ...nextDrafts };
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
      const msg = 'Enter a whole number (0 or higher).';
      setSaveStates((prev) => ({
        ...prev,
        [mealDate]: { isSaving: false, saved: false, error: msg },
      }));
      setToast({ message: msg, tone: 'error' });
      return;
    }

    const servedCount = Number(raw);
    if (!Number.isSafeInteger(servedCount) || servedCount < 0) {
      const msg = 'Served count must be 0 or higher.';
      setSaveStates((prev) => ({
        ...prev,
        [mealDate]: { isSaving: false, saved: false, error: msg },
      }));
      setToast({ message: msg, tone: 'error' });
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
      setToast({ message: saveError.message, tone: 'error' });
      return;
    }

    setRows((prev) =>
      prev.map((row) =>
        row.date === mealDate ? { ...row, served: servedCount } : row
      )
    );
    setSelectedDate(mealDate);
    setSaveStates((prev) => ({
      ...prev,
      [mealDate]: { isSaving: false, saved: true, error: null },
    }));
    setToast({
      message: `Saved ${servedCount} served for ${formatShortDate(mealDate)}`,
      tone: 'success',
    });
  };

  // Order chart chronologically (oldest -> newest)
  const chartData: CapsuleBarDatum[] = useMemo(
    () =>
      [...rows].reverse().map((r) => ({
        key: r.date,
        label: getWeekdayShort(r.date),
        subLabel: formatShortDate(r.date),
        booked: r.booked,
        served: r.served,
      })),
    [rows]
  );

  if (loading && rows.length === 0) {
    return <LoadingView label="Loading last 3 days..." />;
  }

  if (error && rows.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadRecords(false)} />;
  }

  if (rows.length === 0) {
    return (
      <EmptyView
        icon="fact_check"
        title="No records yet"
        message="Pull to refresh to load the last 3 days."
        onRetry={() => void loadRecords(true)}
      />
    );
  }

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.container}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadRecords(true)}
              colors={[Colors.ink]}
              tintColor={Colors.ink}
            />
          }>
          <Text style={styles.sectionEyebrow}>Overview</Text>

          <Card delayIndex={0} style={styles.chartCard}>
            <Text style={styles.chartTitle}>Booked vs served</Text>
            <CapsuleBarChart
              data={chartData}
              selectedKey={selectedDate}
              onSelect={setSelectedDate}
            />
          </Card>

          <Text style={styles.sectionEyebrow}>Daily log · last 3 days</Text>

          {rows.map((item, idx) => {
            const draft = drafts[item.date] ?? '';
            const state = saveStates[item.date];
            const relativeTag = getRelativeDayTag(item.date);
            const diff = item.served !== null ? item.served - item.booked : null;
            const isHighlighted = item.date === selectedDate;

            return (
              <Card
                key={item.date}
                delayIndex={idx + 1}
                style={[styles.dayCard, isHighlighted && styles.dayCardActive]}>
                <View style={styles.cardHeader}>
                  <View style={styles.dateCol}>
                    <View style={styles.titleRow}>
                      <Text style={styles.weekday}>{getWeekdayLong(item.date)}</Text>
                      {relativeTag ? (
                        <View style={styles.relChip}>
                          <Text style={styles.relChipText}>{relativeTag}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.dateText}>{formatShortDate(item.date)}</Text>
                  </View>

                  {diff !== null ? <DifferencePill diff={diff} /> : null}
                </View>

                <View style={styles.statsStrip}>
                  <View style={styles.statCell}>
                    <Text style={styles.statLabel}>Booked</Text>
                    <Text style={styles.statValue}>{item.booked}</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statLabel}>Served</Text>
                    <Text style={styles.statValue}>
                      {item.served !== null ? item.served : '—'}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statLabel}>Diff</Text>
                    <Text style={styles.statValue}>
                      {diff === null ? '—' : diff > 0 ? `+${diff}` : String(diff)}
                    </Text>
                  </View>
                </View>

                <CardHairline />

                <View style={styles.inputRow}>
                  <TextInput
                    value={draft}
                    onFocus={() => setSelectedDate(item.date)}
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
                    placeholderTextColor={Colors.faint}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    editable={!state?.isSaving}
                    onSubmitEditing={() => void handleSave(item.date)}
                    style={styles.input}
                  />
                  <PillButton
                    label="Save"
                    variant="ink"
                    loading={state?.isSaving}
                    onPress={() => void handleSave(item.date)}
                    style={styles.saveBtn}
                  />
                </View>

                {state?.error ? (
                  <Text style={styles.errorText}>{state.error}</Text>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>
      </KeyboardAvoidingView>

      <Toast
        message={toast?.message ?? null}
        tone={toast?.tone ?? 'success'}
        onHide={() => setToast(null)}
      />
    </View>
  );
}

function DifferencePill({ diff }: { diff: number }) {
  const isExact = diff === 0;
  const isExtra = diff > 0;
  const bg = isExact
    ? Colors.comingBg
    : isExtra
      ? Colors.noReplyBg
      : Colors.notComingBg;
  const fg = isExact
    ? Colors.coming
    : isExtra
      ? Colors.noReply
      : Colors.notComing;
  const label = isExact ? 'Exact' : isExtra ? `+${diff} extra` : `${Math.abs(diff)} less`;

  return (
    <View style={[styles.diffPill, { backgroundColor: bg }]}>
      <View style={[styles.diffDot, { backgroundColor: fg }]} />
      <Text style={[styles.diffText, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  sectionEyebrow: {
    ...Typography.sectionLabel,
    marginTop: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  chartCard: {
    gap: Spacing.md,
  },
  chartTitle: {
    ...Typography.cardTitle,
  },
  dayCard: {
    gap: Spacing.md,
  },
  dayCardActive: {
    borderColor: Colors.ink,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  dateCol: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  weekday: {
    ...Typography.day,
  },
  relChip: {
    backgroundColor: Colors.well,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  relChipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    color: Colors.muted,
  },
  dateText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.faint,
  },
  diffPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  diffDot: {
    width: 7,
    height: 7,
    borderRadius: Radius.pill,
  },
  diffText: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.well,
    borderRadius: Radius.inner,
    paddingVertical: 12,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: Colors.hairline,
  },
  statLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.faint,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  inputRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: Colors.well,
    borderWidth: 1,
    borderColor: Colors.hairline,
    borderRadius: Radius.pill,
    paddingHorizontal: 18,
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  saveBtn: {
    minWidth: 96,
  },
  errorText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    color: Colors.notComing,
  },
});
