import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { SpringPressable } from '@/components/common/SpringPressable';
import type {
  Habit,
  HabitCompletion,
} from '@/features/habits/types/habit.types';
import { isHabitScheduledOn } from '@/features/habits/utils/habitDates';
import { useThemeColors } from '@/theme/useThemeColors';
import { getLocalDateKey } from '@/utils/dates';

interface HabitHistoryModalProps {
  visible: boolean;
  habit: Habit;
  completions: HabitCompletion[];
  currentStreak: number;
  longestStreak: number;
  onClose: () => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function HabitHistoryModal({
  visible,
  habit,
  completions,
  currentStreak,
  longestStreak,
  onClose,
}: HabitHistoryModalProps) {
  const { colors } = useThemeColors();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const monthDays = useMemo(() => {
    const offset = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
      const dayNumber = index - offset + 1;
      if (dayNumber < 1 || dayNumber > count) return null;
      return getLocalDateKey(
        new Date(month.getFullYear(), month.getMonth(), dayNumber),
      );
    });
  }, [month]);

  const completed = useMemo(
    () => new Set(completions.map((completion) => completion.date)),
    [completions],
  );
  const monthCompletions = useMemo(
    () =>
      completions.filter((completion) => {
        const date = new Date(`${completion.date}T12:00:00`);
        return (
          date.getFullYear() === month.getFullYear() &&
          date.getMonth() === month.getMonth()
        );
      }).length,
    [completions, month],
  );

  const shiftMonth = (amount: number) => {
    setMonth((current) =>
      new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Close habit history"
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerText}>
              <AppText style={styles.title} numberOfLines={1}>{habit.name}</AppText>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close habit history"
              style={[styles.close, { backgroundColor: colors.surfaceSecondary }]}
            >
              <X color={colors.textSecondary} size={16} />
            </Pressable>
          </View>

          <View style={styles.stats}>
            <View style={[styles.stat, { backgroundColor: colors.background }]}>
              <AppText style={[styles.statValue, { color: colors.primary }]}>
                {currentStreak}
              </AppText>
              <AppText tone="muted" style={styles.statLabel}>Current streak</AppText>
            </View>
            <View style={[styles.stat, { backgroundColor: colors.background }]}>
              <AppText style={[styles.statValue, { color: colors.secondary }]}>
                {longestStreak}
              </AppText>
              <AppText tone="muted" style={styles.statLabel}>Longest streak</AppText>
            </View>
            <View style={[styles.stat, { backgroundColor: colors.background }]}>
              <AppText style={[styles.statValue, { color: habit.color }]}>
                {monthCompletions}
              </AppText>
              <AppText tone="muted" style={styles.statLabel}>This month</AppText>
            </View>
          </View>

          <View style={styles.monthHeader}>
            <AppText style={styles.monthTitle}>
              {month.toLocaleDateString(undefined, {
                month: 'long',
                year: 'numeric',
              })}
            </AppText>
            <View style={styles.monthControls}>
              <SpringPressable
                onPress={() => shiftMonth(-1)}
                accessibilityLabel="Previous history month"
                style={[styles.monthButton, { borderColor: colors.border }]}
              >
                <ChevronLeft color={colors.textSecondary} size={17} />
              </SpringPressable>
              <SpringPressable
                onPress={() => shiftMonth(1)}
                accessibilityLabel="Next history month"
                style={[styles.monthButton, { borderColor: colors.border }]}
              >
                <ChevronRight color={colors.textSecondary} size={17} />
              </SpringPressable>
            </View>
          </View>

          <View style={styles.grid}>
            {WEEKDAYS.map((day, index) => (
              <AppText key={`${day}-${index}`} tone="muted" style={styles.weekday}>
                {day}
              </AppText>
            ))}
            {monthDays.map((date, index) => {
              const isComplete = date ? completed.has(date) : false;
              const isScheduled = date
                ? isHabitScheduledOn(habit.frequency, habit.startDate, date)
                : false;
              const isFuture = date
                ? date > getLocalDateKey(new Date())
                : false;
              return (
                <View key={date ?? `blank-${index}`} style={styles.dayCell}>
                  {date ? (
                    <View
                      style={[
                        styles.day,
                        isComplete
                          ? { backgroundColor: habit.color }
                          : isScheduled && !isFuture
                            ? { borderWidth: 1, borderColor: colors.border }
                            : undefined,
                        isFuture && styles.futureDay,
                      ]}
                    >
                      <AppText
                        style={{
                          color: isComplete
                            ? colors.onPrimary
                            : isScheduled
                              ? colors.textSecondary
                              : colors.muted,
                          fontSize: 12,
                          fontWeight: isComplete ? '700' : '500',
                        }}
                      >
                        {Number(date.slice(-2))}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>

          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: habit.color }]} />
              <AppText tone="muted" style={styles.legendLabel}>Completed</AppText>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendOutline, { borderColor: colors.border }]} />
              <AppText tone="muted" style={styles.legendLabel}>Scheduled</AppText>
            </View>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.recentList}
          >
            {completions
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 8)
              .map((completion) => (
                <View
                  key={completion.date}
                  style={[
                    styles.recentPill,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <AppText tone="secondary" style={styles.recentText}>
                    {new Date(`${completion.date}T12:00:00`).toLocaleDateString(
                      undefined,
                      { month: 'short', day: 'numeric' },
                    )}
                  </AppText>
                </View>
              ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  sheet: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    marginRight: 12,
  },
  title: {
    marginTop: 3,
    fontSize: 19,
    fontWeight: '700',
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 16,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 3,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    marginTop: 2,
    fontSize: 12,
    textAlign: 'center',
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 13,
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  monthControls: {
    flexDirection: 'row',
    gap: 7,
  },
  monthButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  weekday: {
    width: `${100 / 7}%`,
    height: 24,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  futureDay: {
    opacity: 0.4,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendOutline: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
  },
  legendLabel: {
    fontSize: 12,
  },
  recentList: {
    marginTop: 14,
    maxHeight: 34,
  },
  recentPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginRight: 7,
  },
  recentText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
