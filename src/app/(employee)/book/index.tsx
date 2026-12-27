import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { EmptyView, ErrorView, LoadingView, StatusBadge } from '@/components/StateViews';
import { Colors, MIN_TOUCH_TARGET, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import {
  formatLockLabel,
  formatSavedTime,
  formatShortDate,
  getRelativeDayTag,
  getWeekdayLong,
} from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { Booking, BookingStatus } from '@/lib/types';
import { useRefetchOnFocusAndForeground } from '@/lib/useForegroundRefetch';

interface DayCardState {
  isSaving: boolean;
  savedMessage: string | null;
  errorMessage: string | null;
}

function getFriendlySaveError(error: { code?: string; message: string }): string {
  const msg = error.message.toLowerCase();
  if (
    error.code === '42501' ||
    msg.includes('row-level security') ||
    msg.includes('violates row-level')
  ) {
    return 'This day is now locked (past 7:00 AM India time) and can no longer be changed. The open days have been refreshed.';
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

  const handleSelect = async (mealDate: string, isComing: boolean) => {
    if (!session?.user) return;
    const previous = bookings[mealDate];

    // Optimistic UI update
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
      // Restore previous value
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
      // Refresh open dates in case the 7:00 AM lock just passed
      if (saveError.code === '42501') {
        void loadData(true);
      }
      return;
    }

    const savedBooking = data as Booking;
    const normalizedDate = String(savedBooking.meal_date).slice(0, 10);
    setBookings((prev) => ({
      ...prev,
      [normalizedDate]: { ...savedBooking, meal_date: normalizedDate },
    }));
    setCardState((prev) => ({
      ...prev,
      [normalizedDate]: {
        isSaving: false,
        savedMessage: formatSavedTime(savedBooking.updated_at),
        errorMessage: null,
      },
    }));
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadData(true)}
          colors={[Colors.primary]}
          tintColor={Colors.primary}
        />
      }>
      <Text style={styles.greeting}>
        Hello, {profile?.full_name ?? 'there'}. Let the kitchen know if you are eating.
      </Text>

      {error ? (
        <View style={styles.inlineErrorBanner}>
          <AppIcon name="error_outline" size={18} color={Colors.notComing} />
          <Text style={styles.inlineErrorText}>{error}</Text>
        </View>
      ) : null}

      {openDates.map((dateStr) => {
        const booking = bookings[dateStr];
        const status: BookingStatus = !booking
          ? 'no_reply'
          : booking.is_coming
            ? 'coming'
            : 'not_coming';
        const state = cardState[dateStr];
        const relativeTag = getRelativeDayTag(dateStr);
        const comingSelected = status === 'coming';
        const notComingSelected = status === 'not_coming';

        return (
          <View key={dateStr} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.dateInfo}>
                <View style={styles.weekdayRow}>
                  <Text style={styles.weekday}>{getWeekdayLong(dateStr)}</Text>
                  {relativeTag ? (
                    <View style={styles.dayTag}>
                      <Text style={styles.dayTagText}>{relativeTag}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.dateSubtitle}>{formatShortDate(dateStr)}</Text>
              </View>
              <StatusBadge status={status} compact />
            </View>

            <View style={styles.lockRow}>
              <AppIcon name="lock" size={16} color={Colors.secondary} />
              <Text style={styles.lockText}>{formatLockLabel(dateStr)}</Text>
            </View>

            <View style={styles.buttonRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: comingSelected, disabled: state?.isSaving }}
                disabled={state?.isSaving}
                onPress={() => void handleSelect(dateStr, true)}
                style={({ pressed }) => [
                  styles.choiceButton,
                  comingSelected ? styles.comingSelected : styles.comingUnselected,
                  pressed && styles.buttonPressed,
                ]}>
                <AppIcon
                  name="check_circle"
                  size={20}
                  color={comingSelected ? Colors.white : Colors.primary}
                />
                <Text
                  style={[
                    styles.choiceButtonText,
                    { color: comingSelected ? Colors.white : Colors.primary },
                  ]}>
                  Coming
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: notComingSelected, disabled: state?.isSaving }}
                disabled={state?.isSaving}
                onPress={() => void handleSelect(dateStr, false)}
                style={({ pressed }) => [
                  styles.choiceButton,
                  notComingSelected ? styles.notComingSelected : styles.notComingUnselected,
                  pressed && styles.buttonPressed,
                ]}>
                <AppIcon
                  name="cancel"
                  size={20}
                  color={notComingSelected ? Colors.white : Colors.notComing}
                />
                <Text
                  style={[
                    styles.choiceButtonText,
                    { color: notComingSelected ? Colors.white : Colors.notComing },
                  ]}>
                  Not coming
                </Text>
              </Pressable>
            </View>

            <View style={styles.feedbackRow}>
              {state?.isSaving ? (
                <>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={styles.savingText}>Saving...</Text>
                </>
              ) : state?.errorMessage ? (
                <>
                  <AppIcon name="error_outline" size={16} color={Colors.notComing} />
                  <Text style={styles.errorText}>{state.errorMessage}</Text>
                </>
              ) : state?.savedMessage ? (
                <>
                  <AppIcon name="check" size={16} color={Colors.primary} />
                  <Text style={styles.savedText}>{state.savedMessage}</Text>
                </>
              ) : booking ? (
                <>
                  <AppIcon name="check" size={16} color={Colors.secondary} />
                  <Text style={styles.mutedText}>Saved</Text>
                </>
              ) : (
                <Text style={styles.mutedText}>No reply is not counted as coming.</Text>
              )}
            </View>
          </View>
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
  greeting: {
    ...Typography.body,
    color: Colors.secondary,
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  dateInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  weekdayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  weekday: {
    ...Typography.day,
  },
  dayTag: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
  },
  dayTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondary,
  },
  dateSubtitle: {
    ...Typography.body,
    color: Colors.secondary,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    marginTop: -Spacing.xs,
  },
  lockText: {
    ...Typography.caption,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  choiceButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  comingSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  comingUnselected: {
    backgroundColor: Colors.card,
    borderColor: Colors.primary,
  },
  notComingSelected: {
    backgroundColor: Colors.notComing,
    borderColor: Colors.notComing,
  },
  notComingUnselected: {
    backgroundColor: Colors.card,
    borderColor: Colors.notComing,
  },
  choiceButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    minHeight: 20,
  },
  savingText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '500',
  },
  savedText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: Colors.notComing,
    fontWeight: '500',
  },
  mutedText: {
    fontSize: 14,
    color: Colors.secondary,
  },
});
