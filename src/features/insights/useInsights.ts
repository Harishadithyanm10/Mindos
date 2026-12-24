import { useMemo } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { useFocusStore } from '@/stores/focusStore';
import { useHabitStore } from '@/stores/habitStore';
import { useTaskStore } from '@/stores/taskStore';
import { getHabitCurrentStreak, isHabitScheduledOn } from '@/features/habits/utils/habitDates';
import { dateKeyFromValue, getLocalDateKey } from '@/utils/dates';

export type InsightMetric = 'tasks' | 'focus' | 'habits';

export interface DayPoint {
  key: string;
  label: string;
  value: number;
}

export interface HabitWeek {
  id: string;
  name: string;
  color: string;
  days: { key: string; scheduled: boolean; done: boolean }[];
  doneCount: number;
  scheduledCount: number;
}

const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function lastDays(count: number, offset = 0): { key: string; label: string }[] {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (count - 1 - index) - offset);
    return { key: getLocalDateKey(date), label: WEEKDAY_LETTERS[date.getDay()] };
  });
}

/** Derives every insight from tasks, focus sessions and habit completions already in the stores. */
export function useInsights() {
  const user = useAuthStore((state) => state.user);
  const tasks = useTaskStore((state) => state.tasks);
  const tasksLoading = useTaskStore((state) => state.isLoading);
  const sessions = useFocusStore((state) => state.sessions);
  const focusLoading = useFocusStore((state) => state.isLoading);
  const allHabits = useHabitStore((state) => state.habits);
  const habitsLoading = useHabitStore((state) => state.isLoading);

  return useMemo(() => {
    const week = lastDays(7);
    const previousWeek = lastDays(7, 7);
    const habits = allHabits.filter(
      (habit) => habit.userId === user?.uid && habit.isActive,
    );

    const completedTasksByDay = new Map<string, number>();
    tasks.forEach((task) => {
      if (task.status !== 'completed') return;
      const key = dateKeyFromValue(task.completedAt);
      if (key) completedTasksByDay.set(key, (completedTasksByDay.get(key) ?? 0) + 1);
    });

    const focusMinutesByDay = new Map<string, number>();
    sessions.forEach((session) => {
      if (session.type !== 'focus' || session.status !== 'completed') return;
      const key = dateKeyFromValue(session.completedAt ?? session.startedAt);
      if (key) {
        focusMinutesByDay.set(
          key,
          (focusMinutesByDay.get(key) ?? 0) + session.actualDuration / 60,
        );
      }
    });

    const habitsByDay = new Map<string, number>();
    habits.forEach((habit) => {
      habit.completedDates.forEach((key) => {
        habitsByDay.set(key, (habitsByDay.get(key) ?? 0) + 1);
      });
    });

    const series = (source: Map<string, number>, days: { key: string; label: string }[]): DayPoint[] =>
      days.map((day) => ({ ...day, value: Math.round((source.get(day.key) ?? 0) * 10) / 10 }));

    const byMetric: Record<InsightMetric, { current: DayPoint[]; previousTotal: number }> = {
      tasks: {
        current: series(completedTasksByDay, week),
        previousTotal: series(completedTasksByDay, previousWeek).reduce((s, d) => s + d.value, 0),
      },
      focus: {
        current: series(focusMinutesByDay, week).map((d) => ({ ...d, value: Math.round(d.value) })),
        previousTotal: Math.round(
          series(focusMinutesByDay, previousWeek).reduce((s, d) => s + d.value, 0),
        ),
      },
      habits: {
        current: series(habitsByDay, week),
        previousTotal: series(habitsByDay, previousWeek).reduce((s, d) => s + d.value, 0),
      },
    };

    const completedCount = tasks.filter((task) => task.status === 'completed').length;
    const completionRate = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
    const priority = {
      high: tasks.filter((task) => task.priority === 'high').length,
      medium: tasks.filter((task) => task.priority === 'medium').length,
      low: tasks.filter((task) => task.priority === 'low').length,
    };
    const bestStreak = habits.length
      ? Math.max(...habits.map((habit) => getHabitCurrentStreak(habit, habit.completedDates)))
      : 0;

    const habitWeeks: HabitWeek[] = habits.map((habit) => {
      const days = week.map((day) => {
        return {
          key: day.key,
          scheduled: isHabitScheduledOn(habit.frequency, habit.startDate, day.key),
          done: habit.completedDates.includes(day.key),
        };
      });
      return {
        id: habit.id,
        name: habit.name,
        color: habit.color,
        days,
        doneCount: days.filter((day) => day.done).length,
        scheduledCount: days.filter((day) => day.scheduled).length,
      };
    });

    return {
      byMetric,
      completionRate,
      completedCount,
      totalTasks: tasks.length,
      priority,
      bestStreak,
      habitWeeks,
      isLoading: tasksLoading || focusLoading || habitsLoading,
      hasAnyData:
        tasks.length > 0 || sessions.length > 0 || habits.length > 0,
    };
  }, [allHabits, focusLoading, habitsLoading, sessions, tasks, tasksLoading, user?.uid]);
}
