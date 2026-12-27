import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import {
  Card,
  CardHairline,
  SegmentedControl,
  StatusDot,
  Toast,
  type SegmentItem,
} from '@/components/ui';
import { Colors, Fonts, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import {
  formatLockLabel,
  formatSavedTime,
  formatShortDate,
  formatWeekdayShortDate,
  getDeviceKolkataDateString,
  getRelativeDayTag,
  getWeekdayLong,
} from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { Booking, BookingStatus } from '@/lib/types';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

type Choice = 'coming' | 'not_coming';

interface DayCardState {
  isSaving: boolean;
  savedMessage: string | null;
  errorMessage: string | null;
}

const CHOICE_ITEMS: SegmentItem<Choice>[] = [
  {
    id: 'coming',
    label: 'Coming',
    dotColor: Colors.coming,
    activeColor: Colors.coming,
    activeTextColor: Colors.onInk,
  },
  {
    id: 'not_coming',
    label: 'Not coming',
    dotColor: Colors.notComing,
    activeColor: Colors.notComing,
    activeTextColor: Colors.onInk,
  },
];

function getFriendlySaveError(error: { code?: string; message: string }): string {
  const msg = error.message.toLowerCase();
  if (
    error.code === '42501' ||
    msg.includes('row-level security') ||
    msg.includes('violates row-level')
  ) {
    return 'This day is now locked (past 7:00 AM IST). Open days refreshed.';
  }
  return error.message || 'Could not save your choice. Please try again.';
}

export default function BookScreen() {
  const { session, profile } = useAuth();
  const [openDates, setOpenDates] = useState<string[]>([]);
  const [bookings, setBookings] = useState<Record<string, Booking>>({});
  const [cardState, setCardState] = useState<Record<string, DayCardState>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!session?.user) return;
      if (isRefresh) {
        setRefreshing(true);
      } else if (openDates.length === 0) {
        setLoading(true);
      }
      setError(null);

      try {
        const { data: datesData, error: datesError } = await supabase.rpc('open_dates');
        if (datesError) {
          throw new Error(datesError.message);
        }

        const dates = ((datesData as string[] | null) ?? [])
          .map((d) => String(d).slice(0, 10))
          .sort();

        setOpenDates(dates);

        if (dates.length === 0) {
          setBookings({});
          return;
        }

        const { data: bookingsData, error: bookingsError } = await supabase
          .from('bookings')
          .select('user_id, meal_date, is_coming, updated_at')
          .eq('user_id', session.user.id)
          .in('meal_date', dates);

        if (bookingsError) {
          throw new Error(bookingsError.message);
        }

        const mapped: Record<string, Booking> = {};
        for (const row of (bookingsData ?? []) as Booking[]) {
          const key = String(row.meal_date).slice(0, 10);
          mapped[key] = { ...row, meal_date: key };
        }
        setBookings(mapped);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load booking days.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [openDates.length, session?.user]
  );

  useRefetchOnFocusAndForeground(() => loadData(false));

  const handleSelect = async (mealDate: string, choice: Choice) => {
    if (!session?.user) return;
    const isComing = choice === 'coming';
    const previous = bookings[mealDate];

    const optimistic: Booking = {
      user_id: session.user.id,
      meal_date: mealDate,
      is_coming: isComing,
      updated_at: new Date().toISOString(),
    };
    setBookings((prev) => ({ ...prev, [mealDate]: optimistic }));
    setCardState((prev) => ({
      ...prev,
      [mealDate]: { isSaving: true, savedMessage: null, errorMessage: null },
    }));

    const { data, error: saveError } = await supabase
      .from('bookings')
      .upsert(
        {
          meal_date: mealDate,
          is_coming: isComing,
        },
        { onConflict: 'user_id,meal_date' }
      )
      .select('user_id, meal_date, is_coming, updated_at')
      .single();

    if (saveError) {
      setBookings((prev) => {
        const next = { ...prev };
        if (previous) {
          next[mealDate] = previous;
        } else {
          delete next[mealDate];
        }
        return next;
      });
      const message = getFriendlySaveError(saveError);
      setCardState((prev) => ({
        ...prev,
        [mealDate]: { isSaving: false, savedMessage: null, errorMessage: message },
      }));
      setToast({ message, tone: 'error' });
      if (saveError.code === '42501') {
        void loadData(true);
      }
      return;
    }

    const savedBooking = data as Booking;
    const normalizedDate = String(savedBooking.meal_date).slice(0, 10);
    const savedLabel = formatSavedTime(savedBooking.updated_at);
    setBookings((prev) => ({
      ...prev,
      [normalizedDate]: { ...savedBooking, meal_date: normalizedDate },
    }));
    setCardState((prev) => ({
      ...prev,
      [normalizedDate]: {
        isSaving: false,
        savedMessage: savedLabel,
        errorMessage: null,
      },
    }));
    setToast({
      message: `${isComing ? 'Coming' : 'Not coming'} saved for ${formatShortDate(normalizedDate)}`,
      tone: 'success',
    });
  };

  if (loading && openDates.length === 0) {
    return <LoadingView label="Loading open meal days..." />;
  }

  if (error && openDates.length === 0) {
    return <ErrorView message={error} onRetry={() => void loadData(false)} />;
  }

  if (openDates.length === 0) {
    return (
      <EmptyView
        icon="calendar_today"
        title="No open days"
        message="No meal days are currently open for booking."
        onRetry={() => void loadData(true)}
      />
    );
  }

  const firstName = (profile?.full_name ?? 'there').trim().split(/\s+/)[0];
  const todayLabel = formatWeekdayShortDate(getDeviceKolkataDateString());

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.container}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            colors={[Colors.ink]}
            tintColor={Colors.ink}
          />
        }>
        <View style={styles.greetingRow}>
          <View style={styles.greetingTextWrap}>
            <Text style={styles.greeting}>Hi, {firstName}</Text>
            <Text style={styles.greetingSub}>Mark whether you will eat</Text>
          </View>
          <View style={styles.dateChip}>
            <Text style={styles.dateChipText}>{todayLabel}</Text>
          </View>
        </View>

        {error ? (
          <Card style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </Card>
        ) : null}

        {openDates.map((dateStr, idx) => {
          const booking = bookings[dateStr];
          const status: BookingStatus = !booking
            ? 'no_reply'
            : booking.is_coming
              ? 'coming'
              : 'not_coming';
          const selectedChoice: Choice | null = !booking
            ? null
            : booking.is_coming
              ? 'coming'
              : 'not_coming';
          const state = cardState[dateStr];
          const relativeTag = getRelativeDayTag(dateStr);

          return (
            <Card key={dateStr} delayIndex={idx} style={styles.dayCard}>
              <View style={styles.cardHeader}>
                <View style={styles.dateInfo}>
                  <View style={styles.weekdayRow}>
                    <Text style={styles.weekday}>{getWeekdayLong(dateStr)}</Text>
                    {relativeTag ? (
                      <View style={styles.relChip}>
                        <Text style={styles.relChipText}>{relativeTag}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.dateSubtitle}>{formatShortDate(dateStr)}</Text>
                </View>

                <StatusDot status={status} />
              </View>

              <View style={styles.lockChip}>
                <AppIcon name="lock" size={14} color={Colors.muted} />
                <Text style={styles.lockText}>{formatLockLabel(dateStr)}</Text>
              </View>

              <SegmentedControl
                items={CHOICE_ITEMS}
                value={selectedChoice}
                disabled={state?.isSaving}
                onChange={(val) => void handleSelect(dateStr, val)}
                accessibilityLabel={`Meal choice for ${getWeekdayLong(dateStr)} ${formatShortDate(dateStr)}`}
              />

              <CardHairline />

              <View style={styles.footerRow}>
                {state?.isSaving ? (
                  <>
                    <ActivityIndicator size="small" color={Colors.ink} />
                    <Text style={styles.savingText}>Saving...</Text>
                  </>
                ) : state?.errorMessage ? (
                  <Text style={styles.errorText}>{state.errorMessage}</Text>
                ) : state?.savedMessage ? (
                  <>
                    <AppIcon name="check" size={15} color={Colors.coming} />
                    <Text style={styles.savedText}>{state.savedMessage}</Text>
                  </>
                ) : booking ? (
                  <>
                    <AppIcon name="check" size={15} color={Colors.muted} />
                    <Text style={styles.faintText}>Saved</Text>
                  </>
                ) : (
                  <Text style={styles.faintText}>No reply is not counted as coming.</Text>
                )}
              </View>
            </Card>
          );
        })}
      </ScrollView>

      <Toast
        message={toast?.message ?? null}
        tone={toast?.tone ?? 'success'}
        onHide={() => setToast(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  greetingTextWrap: {
    flex: 1,
    gap: Spacing.xs,
  },
  greeting: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 24,
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  greetingSub: {
    ...Typography.label,
  },
  dateChip: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.rim,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  dateChipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.ink,
  },
  errorCard: {
    backgroundColor: Colors.notComingBg,
    borderColor: 'rgba(177, 65, 42, 0.2)',
  },
  dayCard: {
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  dateInfo: {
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
    ...Typography.day,
    fontSize: 22,
  },
  relChip: {
    backgroundColor: Colors.well,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  relChipText: {
    fontFamily: Fonts.semiBold,
    fontSize: 11.5,
    color: Colors.muted,
  },
  dateSubtitle: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.faint,
  },
  lockChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: Colors.well,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  lockText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.muted,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 18,
  },
  savingText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    color: Colors.ink,
  },
  savedText: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    color: Colors.coming,
  },
  faintText: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.faint,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    color: Colors.notComing,
  },
});
