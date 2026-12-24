import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Link, router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import {
  Bell,
  BookOpen,
  Briefcase,
  Flame,
  UserRound,
} from 'lucide-react-native';
import { Avatar } from '@/components/common/Avatar';
import { DailyProgressCard } from '@/components/common/DailyProgressCard';
import { FocusTimerCard } from '@/components/common/FocusTimerCard';
import { SpringPressable } from '@/components/common/SpringPressable';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { useAuthStore } from '@/stores/authStore';
import { useHabitStore } from '@/stores/habitStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useTaskStore } from '@/stores/taskStore';
import { dateKeyFromValue, getLocalDateKey } from '@/utils/dates';
import { useThemeColors } from '@/theme/useThemeColors';

function SmallRing({
  percentage,
  color,
  trackColor,
}: {
  percentage: number;
  color: string;
  trackColor: string;
}) {
  const size = 44;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(1, Math.max(0, percentage / 100)));

  return (
    <View style={[styles.smallRingWrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.smallRingCenter}>
        <AppText style={styles.smallRingText}>{percentage}%</AppText>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const tasks = useTaskStore((state) => state.tasks);
  const allHabits = useHabitStore((state) => state.habits);
  const focusDuration = useSettingsStore((state) => state.focusDuration);
  const { colors, mode } = useThemeColors();
  const todayKey = getLocalDateKey(new Date());

  const habits = useMemo(
    () => allHabits.filter((habit) => habit.userId === user?.uid),
    [allHabits, user?.uid],
  );

  const todayTasks = tasks.filter((task) => {
    const dueDate = dateKeyFromValue(task.dueDate);
    const createdDate = dateKeyFromValue(task.createdAt);
    return dueDate === todayKey || (!dueDate && createdDate === todayKey);
  });

  const completedToday = todayTasks.filter(
    (task) => task.status === 'completed',
  ).length;

  const inProgressTasks = tasks
    .filter((task) => task.status === 'pending')
    .slice(0, 4);

  const highTasks = tasks.filter((t) => t.priority === 'high');
  const medTasks = tasks.filter((t) => t.priority === 'medium');
  const lowTasks = tasks.filter((t) => t.priority === 'low');

  const pctFor = (list: typeof tasks) => {
    if (!list.length) return 0;
    const done = list.filter((t) => t.status === 'completed').length;
    return Math.round((done / list.length) * 100);
  };

  const completedHabitsToday = habits.filter((h) =>
    h.completedDates.includes(todayKey),
  ).length;
  const habitsPct = habits.length
    ? Math.round((completedHabitsToday / habits.length) * 100)
    : 0;

  const taskGroups = [
    {
      title: 'Office Project',
      count: `${highTasks.length} Tasks`,
      pct: pctFor(highTasks),
      icon: Briefcase,
      bg: mode === 'dark' ? 'rgba(245, 197, 24, 0.14)' : '#FFE4F2',
      color: mode === 'dark' ? '#F5C518' : '#F478B8',
      onPress: () => router.push('/(tabs)/tasks'),
    },
    {
      title: 'Personal Project',
      count: `${medTasks.length} Tasks`,
      pct: pctFor(medTasks),
      icon: UserRound,
      bg: mode === 'dark' ? 'rgba(169, 139, 245, 0.16)' : '#EDE8FF',
      color: mode === 'dark' ? '#A98BF5' : '#9260F4',
      onPress: () => router.push('/(tabs)/tasks'),
    },
    {
      title: 'Daily Study',
      count: `${lowTasks.length} Tasks`,
      pct: pctFor(lowTasks),
      icon: BookOpen,
      bg: mode === 'dark' ? 'rgba(255, 145, 66, 0.16)' : '#FFE6D4',
      color: '#FF9142',
      onPress: () => router.push('/(tabs)/tasks'),
    },
    {
      title: 'Daily Habits',
      count: `${habits.length} Rituals`,
      pct: habitsPct,
      icon: Flame,
      bg: mode === 'dark' ? 'rgba(52, 211, 153, 0.15)' : '#DCFCE7',
      color: mode === 'dark' ? '#34D399' : '#22C55E',
      onPress: () => router.push('/(tabs)/habits'),
    },
  ];

  const displayName =
    user?.displayName?.trim() || user?.email?.split('@')[0] || 'Livia Vaccaro';

  return (
    <ScreenContainer>
      <Animated.View
        entering={FadeInDown.delay(30)
          .duration(400)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={styles.headerRow}
      >
        <Link href="/(tabs)/profile" asChild>
          <Pressable style={styles.profileCluster}>
            <View
              style={[
                styles.avatarRing,
                { borderColor: colors.primary },
              ]}
            >
              <Avatar
                name={user?.displayName ?? user?.email?.split('@')[0]}
                photoURL={user?.photoURL}
                size={42}
              />
            </View>
            <View style={styles.greetingCol}>
              <AppText tone="muted" style={styles.helloText}>
                Hello!
              </AppText>
              <AppText style={styles.nameText} numberOfLines={1}>
                {displayName}
              </AppText>
            </View>
          </Pressable>
        </Link>

        <SpringPressable
          onPress={() => router.push('/(tabs)/calendar')}
          accessibilityLabel="Today's schedule"
          scaleTo={0.9}
        >
          <View
            style={[
              styles.bellBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Bell color={colors.text} size={20} />
            <View
              style={[styles.bellDot, { backgroundColor: colors.primary }]}
            />
          </View>
        </SpringPressable>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(70)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
      >
        <DailyProgressCard
          completed={completedToday}
          total={todayTasks.length}
          onPress={() => router.push('/(tabs)/calendar')}
        />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(110)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
      >
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>Progress</AppText>
          <View
            style={[
              styles.countBadge,
              { backgroundColor: colors.accentSoft },
            ]}
          >
            <AppText style={[styles.countText, { color: colors.primary }]}>
              {inProgressTasks.length}
            </AppText>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalScroll}
        >
          {(inProgressTasks.length > 0
            ? inProgressTasks
            : [
                {
                  id: 'placeholder-1',
                  title: 'Add your first task with +',
                  priority: 'high' as const,
                  status: 'pending' as const,
                  createdAt: todayKey,
                },
              ]
          ).map((task, idx) => {
            const isBlue = idx % 2 === 0;
            const cardBg =
              mode === 'dark'
                ? colors.surface
                : isBlue
                  ? '#E7F3FF'
                  : '#FFE9E1';
            const barColor =
              mode === 'dark'
                ? isBlue
                  ? colors.primary
                  : colors.secondary
                : isBlue
                  ? '#0087FF'
                  : '#FF7D53';
            const badgeBg =
              mode === 'dark'
                ? 'rgba(245, 197, 24, 0.14)'
                : isBlue
                  ? '#FFE4F2'
                  : '#EDE8FF';
            const Icon = isBlue ? Briefcase : UserRound;
            const iconColor =
              mode === 'dark'
                ? colors.primary
                : isBlue
                  ? '#F478B8'
                  : '#9260F4';

            return (
              <SpringPressable
                key={task.id}
                onPress={() => {
                  if (task.id.startsWith('placeholder')) {
                    router.push('/(tabs)/tasks');
                  } else {
                    router.push({
                      pathname: '/tasks/[id]',
                      params: { id: task.id },
                    });
                  }
                }}
                scaleTo={0.96}
              >
                <View
                  style={[
                    styles.inProgressCard,
                    {
                      backgroundColor: cardBg,
                      borderWidth: 1,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.inProgressTop}>
                    <AppText tone="muted" style={styles.projectLabel}>
                      {task.priority === 'high'
                        ? 'Office Project'
                        : 'Personal Project'}
                    </AppText>
                    <View
                      style={[
                        styles.miniIconBox,
                        { backgroundColor: badgeBg },
                      ]}
                    >
                      <Icon color={iconColor} size={13} />
                    </View>
                  </View>

                  <AppText
                    style={styles.inProgressTitle}
                    numberOfLines={2}
                  >
                    {task.title}
                  </AppText>

                  <View
                    style={[
                      styles.progressTrack,
                      {
                        backgroundColor:
                          mode === 'dark'
                            ? 'rgba(255,255,255,0.08)'
                            : '#FFFFFF',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        {
                          backgroundColor: barColor,
                          width: idx % 2 === 0 ? '68%' : '48%',
                        },
                      ]}
                    />
                  </View>
                </View>
              </SpringPressable>
            );
          })}
        </ScrollView>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(130)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
      >
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>Focus Timer</AppText>
        </View>
        <FocusTimerCard duration={focusDuration} />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(150)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
      >
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>Task Groups</AppText>
          <View
            style={[
              styles.countBadge,
              { backgroundColor: colors.accentSoft },
            ]}
          >
            <AppText style={[styles.countText, { color: colors.primary }]}>
              {taskGroups.length}
            </AppText>
          </View>
        </View>

        <View style={styles.groupsList}>
          {taskGroups.map((group) => {
            const Icon = group.icon;
            return (
              <SpringPressable
                key={group.title}
                onPress={group.onPress}
                scaleTo={0.97}
              >
                <View
                  style={[
                    styles.groupCard,
                    {
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.border,
                      shadowColor: colors.primary,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.groupIconBox,
                      { backgroundColor: group.bg },
                    ]}
                  >
                    <Icon color={group.color} size={19} />
                  </View>
                  <View style={styles.groupMiddle}>
                    <AppText style={styles.groupTitle}>{group.title}</AppText>
                    <AppText tone="muted" style={styles.groupCount}>
                      {group.count}
                    </AppText>
                  </View>
                  <SmallRing
                    percentage={group.pct}
                    color={group.color}
                    trackColor={
                      mode === 'dark' ? 'rgba(255,255,255,0.09)' : group.bg
                    }
                  />
                </View>
              </SpringPressable>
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
  profileCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  greetingCol: {
    flex: 1,
    minWidth: 0,
  },
  helloText: {
    fontSize: 13,
    fontWeight: '500',
  },
  nameText: {
    fontSize: 19,
    fontWeight: '700',
    marginTop: 1,
  },
  avatarRing: {
    padding: 2,
    borderRadius: 26,
    borderWidth: 1.5,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
  },
  horizontalScroll: {
    gap: 12,
    paddingRight: 8,
  },
  inProgressCard: {
    width: 206,
    borderRadius: 20,
    padding: 16,
    justifyContent: 'space-between',
    minHeight: 118,
  },
  inProgressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  projectLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  miniIconBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inProgressTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: 8,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  groupsList: {
    gap: 12,
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    padding: 14,
    gap: 12,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  groupIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupMiddle: {
    flex: 1,
    minWidth: 0,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  groupCount: {
    fontSize: 12,
    marginTop: 2,
  },
  smallRingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallRingCenter: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallRingText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
