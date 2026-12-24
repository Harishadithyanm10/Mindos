import type { Habit, HabitFrequency } from '@/features/habits/types/habit.types';
import { getLocalDateKey } from '@/utils/dates';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseDateKey(value: string): Date | null {
  if (!DATE_PATTERN.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function addDaysToDateKey(value: string, days: number): string {
  const date = parseDateKey(value);
  if (!date) throw new Error('A valid YYYY-MM-DD date is required.');
  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
}

export function isHabitScheduledOn(
  frequency: HabitFrequency,
  startDate: string,
  dateKey: string,
): boolean {
  const date = parseDateKey(dateKey);
  const start = parseDateKey(startDate);
  if (!date || !start || date < start) return false;
  if (frequency.type === 'daily') return true;
  if (!frequency.weekdays.includes(date.getDay())) return false;
  if (frequency.type === 'weekdays') return true;

  const intervalWeeks = frequency.intervalWeeks ?? 1;
  const startWeek = new Date(start);
  startWeek.setDate(startWeek.getDate() - startWeek.getDay());
  const dateWeek = new Date(date);
  dateWeek.setDate(dateWeek.getDate() - dateWeek.getDay());
  const weeksApart = Math.round(
    (dateWeek.getTime() - startWeek.getTime()) / (7 * 24 * 60 * 60 * 1000),
  );
  return weeksApart % intervalWeeks === 0;
}

function scheduledDatesBetween(
  habit: Pick<Habit, 'frequency' | 'startDate'>,
  endDate: string,
): string[] {
  const start = parseDateKey(habit.startDate);
  const end = parseDateKey(endDate);
  if (!start || !end || end < start) return [];

  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const key = getLocalDateKey(cursor);
    if (isHabitScheduledOn(habit.frequency, habit.startDate, key)) {
      dates.push(key);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function getHabitCurrentStreak(
  habit: Pick<Habit, 'frequency' | 'startDate'>,
  completedDates: readonly string[],
  today = new Date(),
): number {
  const todayKey = getLocalDateKey(today);
  const scheduled = scheduledDatesBetween(habit, todayKey);
  const completed = new Set(completedDates);
  let index = scheduled.length - 1;

  if (index >= 0 && scheduled[index] === todayKey && !completed.has(todayKey)) {
    index -= 1;
  }

  let streak = 0;
  for (; index >= 0; index -= 1) {
    if (!completed.has(scheduled[index])) break;
    streak += 1;
  }
  return streak;
}

export function getHabitLongestStreak(
  habit: Pick<Habit, 'frequency' | 'startDate'>,
  completedDates: readonly string[],
  throughDate = new Date(),
): number {
  const scheduled = scheduledDatesBetween(habit, getLocalDateKey(throughDate));
  const completed = new Set(completedDates);
  let current = 0;
  let longest = 0;

  for (const date of scheduled) {
    if (completed.has(date)) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }
  return longest;
}

export function getHabitStatistics(
  habit: Habit,
  today = new Date(),
): {
  currentStreak: number;
  longestStreak: number;
  weeklyCompleted: number;
  weeklyScheduled: number;
  weeklyCompletionPercent: number;
} {
  const todayKey = getLocalDateKey(today);
  const weekStart = new Date(today);
  weekStart.setHours(12, 0, 0, 0);
  weekStart.setDate(today.getDate() - 6);

  let weeklyCompleted = 0;
  let weeklyScheduled = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + offset);
    const dateKey = getLocalDateKey(day);
    if (dateKey > todayKey) continue;
    if (isHabitScheduledOn(habit.frequency, habit.startDate, dateKey)) {
      weeklyScheduled += 1;
      if (habit.completedDates.includes(dateKey)) weeklyCompleted += 1;
    }
  }

  return {
    currentStreak: getHabitCurrentStreak(habit, habit.completedDates, today),
    longestStreak: getHabitLongestStreak(habit, habit.completedDates, today),
    weeklyCompleted,
    weeklyScheduled,
    weeklyCompletionPercent: weeklyScheduled
      ? Math.round((weeklyCompleted / weeklyScheduled) * 100)
      : 0,
  };
}

export function isValidHabitFrequency(frequency: HabitFrequency): boolean {
  if (!Array.isArray(frequency.weekdays)) return false;
  if (
    frequency.weekdays.some(
      (day) => !Number.isInteger(day) || day < 0 || day > 6,
    )
  ) {
    return false;
  }
  if (new Set(frequency.weekdays).size !== frequency.weekdays.length) {
    return false;
  }
  if (frequency.type === 'daily') return frequency.weekdays.length === 0;
  if (frequency.weekdays.length === 0) return false;
  if (frequency.type === 'weekdays') return true;
  return (
    frequency.type === 'custom' &&
    Number.isInteger(frequency.intervalWeeks) &&
    (frequency.intervalWeeks ?? 0) >= 1 &&
    (frequency.intervalWeeks ?? 0) <= 52
  );
}
