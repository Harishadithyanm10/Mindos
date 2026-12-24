import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';
import type { Habit } from '@/features/habits/types/habit.types';
import { isHabitScheduledOn } from '@/features/habits/utils/habitDates';
import { getLocalDateKey } from '@/utils/dates';

function getWeekDates(): Date[] {
  const today = new Date();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - 6 + index);
    return date;
  });
}

function RhythmBar({
  count,
  intensity,
  isToday,
  label,
  index,
}: {
  count: number;
  intensity: number;
  isToday: boolean;
  label: string;
  index: number;
}) {
  const { colors } = useThemeColors();
  const targetPercent = Math.max(16, intensity * 100);
  const barHeight = useSharedValue(16);

  useEffect(() => {
    barHeight.value = withDelay(
      index * 45,
      withSpring(targetPercent, {
        damping: 16,
        stiffness: 160,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [barHeight, index, targetPercent]);

  const fillStyle = useAnimatedStyle(() => ({
    height: `${barHeight.value}%`,
  }));

  return (
    <View className="items-center gap-2">
      <View
        className="h-10 w-7 items-end justify-end overflow-hidden rounded-full"
        style={{
          backgroundColor: colors.surfaceSecondary,
          borderWidth: isToday ? 1 : 0,
          borderColor: isToday ? colors.secondary : 'transparent',
        }}
      >
        <Animated.View
          className="w-full rounded-full"
          style={[
            {
              backgroundColor: count > 0 ? colors.secondary : colors.border,
              opacity: count > 0 ? 0.55 + intensity * 0.45 : 0.55,
            },
            fillStyle,
          ]}
        />
      </View>
      <AppText
        tone={isToday ? 'accent' : 'muted'}
        className={`text-xs ${isToday ? 'font-bold' : 'font-medium'}`}
      >
        {label}
      </AppText>
    </View>
  );
}

export function WeeklyHabitRhythm({ habits }: { habits: Habit[] }) {
  const days = getWeekDates();
  const todayKey = getLocalDateKey(new Date());

  return (
    <View className="mt-4 flex-row items-end justify-between">
      {days.map((date, index) => {
        const key = getLocalDateKey(date);
        const scheduled = habits.filter((habit) =>
          isHabitScheduledOn(habit.frequency, habit.startDate, key),
        ).length;
        const count = habits.filter(
          (habit) =>
            isHabitScheduledOn(habit.frequency, habit.startDate, key) &&
            habit.completedDates.includes(key),
        ).length;
        const isToday = key === todayKey;
        const intensity =
          scheduled > 0 ? count / scheduled : 0;

        return (
          <RhythmBar
            key={key}
            count={count}
            intensity={intensity}
            isToday={isToday}
            label={date.toLocaleDateString(undefined, { weekday: 'narrow' })}
            index={index}
          />
        );
      })}
    </View>
  );
}
