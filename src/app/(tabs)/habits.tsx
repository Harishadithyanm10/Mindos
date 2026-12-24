import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  FadeInDown,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  ZoomIn,
} from 'react-native-reanimated';
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react-native';
import { AnimatedProgressBar } from '@/components/common/AnimatedProgressBar';
import { EmptyState } from '@/components/common/EmptyState';
import { SpringPressable } from '@/components/common/SpringPressable';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { useAuthStore } from '@/stores/authStore';
import { useHabitStore } from '@/stores/habitStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { getConsecutiveStreak, getLocalDateKey } from '@/utils/dates';
import type { Habit } from '@/features/habits/types/habit.types';

function WeeklyPillBar({
  label,
  ratio,
  index,
}: {
  label: string;
  ratio: number;
  index: number;
}) {
  const { colors, mode } = useThemeColors();
  const target = Math.max(18, ratio * 100);
  const fillH = useSharedValue(18);

  useEffect(() => {
    fillH.value = withDelay(
      index * 45,
      withSpring(target, {
        damping: 16,
        stiffness: 150,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [fillH, index, target]);

  const fillStyle = useAnimatedStyle(() => ({
    height: `${fillH.value}%`,
  }));

  return (
    <View style={styles.barCol}>
      <View
        style={[
          styles.barTrack,
          {
            backgroundColor:
              mode === 'dark' ? 'rgba(255,255,255,0.06)' : colors.accentSoft,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.barFill,
            { backgroundColor: colors.primary },
            fillStyle,
          ]}
        />
      </View>
      <AppText tone="muted" style={styles.barLabel}>
        {label}
      </AppText>
    </View>
  );
}

const HABIT_ICONS = [Droplets, Dumbbell, BookOpen, Flame];
const HABIT_BGS = ['#E7F3FF', '#EDE8FF', '#FFE6D4', '#FFE4F2'];
const HABIT_COLORS = ['#0087FF', '#5F33E1', '#FF9142', '#F478B8'];

export default function HabitsScreen() {
  const user = useAuthStore((state) => state.user);
  const allHabits = useHabitStore((state) => state.habits);
  const addHabit = useHabitStore((state) => state.addHabit);
  const toggleHabit = useHabitStore((state) => state.toggleHabit);
  const deleteHabit = useHabitStore((state) => state.deleteHabit);
  const { colors, mode } = useThemeColors();

  const [title, setTitle] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const todayKey = getLocalDateKey(new Date());

  const habits = useMemo(
    () => allHabits.filter((habit) => habit.userId === user?.uid),
    [allHabits, user?.uid],
  );

  const completedToday = habits.filter((h) =>
    h.completedDates.includes(todayKey),
  ).length;
  const pct = habits.length
    ? Math.round((completedToday / habits.length) * 100)
    : 0;

  const bestStreak = useMemo(() => {
    if (!habits.length) return 0;
    return Math.max(
      ...habits.map((h) => getConsecutiveStreak(h.completedDates)),
    );
  }, [habits]);

  const weekDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - 6 + i);
      return d;
    });
  }, []);

  const handleAddHabit = async () => {
    if (!user?.uid) {
      setFormError('Sign in again before adding a habit.');
      return;
    }
    if (!title.trim()) {
      setFormError('Give your habit a short name.');
      return;
    }
    const created = await addHabit({
      name: title.trim(),
      icon: 'flame',
      category: 'Personal',
      color: colors.primary,
      frequency: { type: 'daily', weekdays: [0, 1, 2, 3, 4, 5, 6] },
      startDate: todayKey,
    });
    if (created) {
      setTitle('');
      setFormError(null);
      setShowAdd(false);
    }
  };

  return (
    <ScreenContainer>
      <Animated.View
        entering={FadeInDown.delay(30)
          .duration(400)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={styles.headerRow}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Back"
          hitSlop={10}
          style={styles.iconBtn}
        >
          <ArrowLeft color={colors.text} size={22} />
        </Pressable>
        <AppText style={styles.headerTitle}>Daily Habits</AppText>
        <SpringPressable
          onPress={() => router.push('/settings')}
          accessibilityLabel="Open settings"
          scaleTo={0.9}
        >
          <View
            style={[
              styles.gearBtn,
              { backgroundColor: colors.primary },
            ]}
          >
            <Settings color={colors.onPrimary} size={18} />
          </View>
        </SpringPressable>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(70)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
      >
        <LinearGradient
          colors={
            mode === 'dark'
              ? ['#9E82F6', '#D5B58B', '#F5C542']
              : ['#7E5BFF', '#6B46F0', '#5F33E1']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.heroCard,
            {
              shadowColor: colors.primary,
            },
          ]}
        >
          <View style={styles.heroLeft}>
            <AppText style={styles.heroTitle}>{bestStreak} Day Streak</AppText>
            <AppText style={styles.heroSub}>
              {completedToday} of {habits.length} habits completed today
            </AppText>
          </View>
          <View style={styles.ringBox}>
            <Svg width={56} height={56}>
              <Circle
                cx={28}
                cy={28}
                r={23}
                fill="none"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth={5}
              />
              <Circle
                cx={28}
                cy={28}
                r={23}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={5}
                strokeDasharray={`${Math.PI * 46 * (pct / 100)} ${Math.PI * 46}`}
                strokeLinecap="round"
                transform="rotate(-90 28 28)"
              />
            </Svg>
            <View style={styles.ringCenter}>
              <AppText style={styles.ringText}>{pct}%</AppText>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {showAdd ? (
        <Animated.View
          entering={FadeInDown.duration(260).springify()}
          style={[
            styles.addBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary,
            },
          ]}
        >
          <Plus color={colors.primary} size={18} />
          <TextInput
            autoFocus
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              setFormError(null);
            }}
            onSubmitEditing={handleAddHabit}
            placeholder="New habit name..."
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            style={[styles.addInput, { color: colors.text }]}
          />
          <SpringPressable
            onPress={handleAddHabit}
            accessibilityLabel="Add habit"
            scaleTo={0.9}
          >
            <View
              style={[styles.addSendBtn, { backgroundColor: colors.primary }]}
            >
              <ArrowUp color="#FFFFFF" size={16} strokeWidth={2.5} />
            </View>
          </SpringPressable>
        </Animated.View>
      ) : null}
      {formError ? (
        <AppText tone="danger" style={styles.errorText}>
          {formError}
        </AppText>
      ) : null}

      <Animated.View
        entering={FadeInDown.delay(110)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
      >
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>Today’s Habits</AppText>
          <Pressable onPress={() => setShowAdd(true)}>
            <AppText style={[styles.addNewText, { color: colors.primary }]}>
              + Add Habit
            </AppText>
          </Pressable>
        </View>

        {habits.length ? (
          <View style={styles.habitsList}>
            {habits.map((habit: Habit, index: number) => {
              const isComplete = habit.completedDates.includes(todayKey);
              const streak = getConsecutiveStreak(habit.completedDates);
              const Icon = HABIT_ICONS[index % HABIT_ICONS.length];
              const iconBg =
                mode === 'dark'
                  ? 'rgba(169, 139, 245, 0.14)'
                  : HABIT_BGS[index % HABIT_BGS.length];
              const iconColor =
                mode === 'dark'
                  ? colors.secondary
                  : HABIT_COLORS[index % HABIT_COLORS.length];

              return (
                <Animated.View
                  key={habit.id}
                  entering={FadeInDown.delay(Math.min(index * 45, 180))
                    .duration(340)
                    .springify()
                    .reduceMotion(ReduceMotion.System)}
                  layout={LinearTransition.springify().reduceMotion(
                    ReduceMotion.System,
                  )}
                  style={[
                    styles.habitCard,
                    {
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.border,
                      shadowColor: colors.primary,
                    },
                  ]}
                >
                  <View style={styles.habitRow}>
                    <View
                      style={[
                        styles.habitIconBox,
                        { backgroundColor: iconBg },
                      ]}
                    >
                      <Icon color={iconColor} size={19} />
                    </View>

                    <View style={styles.habitMiddle}>
                      <AppText style={styles.habitTitle} numberOfLines={1}>
                        {habit.title}
                      </AppText>
                      <AppText
                        style={{
                          color: isComplete ? colors.success : colors.muted,
                          fontSize: 12,
                          fontWeight: isComplete ? '600' : '400',
                          marginTop: 2,
                        }}
                      >
                        {isComplete ? '✓ Completed' : `${streak} day streak`}
                      </AppText>
                      <View style={styles.habitBarWrap}>
                        <AnimatedProgressBar
                          progress={isComplete ? 1 : 0.3}
                          color={colors.primary}
                          secondaryColor={colors.secondary}
                          height={4}
                        />
                      </View>
                    </View>

                    <View style={styles.habitRight}>
                      <Pressable
                        onPress={() => void deleteHabit(habit.id)}
                        hitSlop={8}
                        style={styles.deleteBtn}
                        accessibilityLabel={`Delete ${habit.title}`}
                      >
                        <Trash2 color={colors.muted} size={14} />
                      </Pressable>

                      <SpringPressable
                        onPress={() => void toggleHabit(habit.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isComplete }}
                        scaleTo={0.85}
                      >
                        <View
                          style={[
                            styles.checkCircle,
                            {
                              backgroundColor: isComplete
                                ? colors.primary
                                : 'transparent',
                              borderColor: isComplete
                                ? colors.primary
                                : colors.border,
                            },
                          ]}
                        >
                          {isComplete ? (
                            <Animated.View entering={ZoomIn.duration(180)}>
                              <Check
                                color={colors.onPrimary}
                                size={14}
                                strokeWidth={2.8}
                              />
                            </Animated.View>
                          ) : null}
                        </View>
                      </SpringPressable>
                    </View>
                  </View>
                </Animated.View>
              );
            })}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.surface,
                shadowColor: colors.primary,
              },
            ]}
          >
            <EmptyState
              icon={Flame}
              title="Start your first habit"
              description="Tap + at the top right to build a daily ritual."
            />
          </View>
        )}
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(160)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={[
          styles.weeklyCard,
          {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: colors.primary,
          },
        ]}
      >
        <AppText style={styles.weeklyTitle}>Weekly Progress</AppText>
        <View style={styles.weeklyRow}>
          {weekDays.map((date, idx) => {
            const key = getLocalDateKey(date);
            const doneCount = habits.filter((h) =>
              h.completedDates.includes(key),
            ).length;
            const ratio = habits.length > 0 ? doneCount / habits.length : 0.2;
            return (
              <WeeklyPillBar
                key={key}
                label={date.toLocaleDateString(undefined, { weekday: 'short' })}
                ratio={ratio}
                index={idx}
              />
            );
          })}
        </View>
      </Animated.View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  gearBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  heroLeft: {
    flex: 1,
    paddingRight: 12,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  heroSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 4,
  },
  ringBox: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  addBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 46,
  },
  addInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    height: '100%',
  },
  addSendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  addNewText: {
    fontSize: 12,
    fontWeight: '700',
  },
  habitsList: {
    gap: 10,
  },
  habitCard: {
    borderRadius: 18,
    padding: 14,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  habitIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitMiddle: {
    flex: 1,
    minWidth: 0,
  },
  habitTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  habitBarWrap: {
    marginTop: 8,
  },
  habitRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 20,
    paddingHorizontal: 16,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  weeklyCard: {
    borderRadius: 20,
    padding: 18,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  weeklyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  weeklyRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  barTrack: {
    width: 14,
    height: 54,
    borderRadius: 7,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
});
