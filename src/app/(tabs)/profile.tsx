import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  ChevronRight,
  Flame,
  HelpCircle,
  Info,
  Moon,
  NotebookPen,
  Pencil,
  Settings,
  Shield,
  Target,
} from 'lucide-react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { Avatar } from '@/components/common/Avatar';
import { SpringPressable } from '@/components/common/SpringPressable';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { useAuthStore } from '@/stores/authStore';
import { useHabitStore } from '@/stores/habitStore';
import { useTaskStore } from '@/stores/taskStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { getConsecutiveStreak } from '@/utils/dates';

export default function ProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const error = useAuthStore((state) => state.error);
  const tasks = useTaskStore((state) => state.tasks);
  const allHabits = useHabitStore((state) => state.habits);
  const { colors, mode } = useThemeColors();

  const habits = useMemo(
    () => allHabits.filter((h) => h.userId === user?.uid),
    [allHabits, user?.uid],
  );

  const bestStreak = useMemo(() => {
    if (!habits.length) return 0;
    return Math.max(
      ...habits.map((h) => getConsecutiveStreak(h.completedDates)),
    );
  }, [habits]);

  const goalRate = useMemo(() => {
    if (!tasks.length) return 0;
    const done = tasks.filter((t) => t.status === 'completed').length;
    return Math.round((done / tasks.length) * 100);
  }, [tasks]);

  const displayName =
    user?.displayName || user?.email?.split('@')[0] || 'Livia Vaccaro';

  const menuRows = [
    {
      label: 'My Profile & Account',
      icon: Flame,
      onPress: () => router.push('/settings/account'),
    },
    {
      label: 'Daily Habits',
      icon: Target,
      onPress: () => router.push('/(tabs)/habits'),
    },
    {
      label: 'Notes',
      icon: NotebookPen,
      onPress: () => router.push('/(tabs)/notes'),
    },
    {
      label: 'Appearance',
      icon: Moon,
      value: mode === 'dark' ? 'Dark' : 'Light',
      onPress: () => router.push('/settings/appearance'),
    },
    {
      label: 'Focus & Timer',
      icon: Settings,
      onPress: () => router.push('/settings/focus'),
    },
    {
      label: 'Notifications',
      icon: Bell,
      onPress: () => router.push('/settings/notifications'),
    },
    {
      label: 'Data & Privacy',
      icon: Shield,
      onPress: () => router.push('/settings/privacy'),
    },
    {
      label: 'Help & Support',
      icon: HelpCircle,
      onPress: () => router.push('/settings/help'),
    },
    {
      label: 'About MindOS',
      icon: Info,
      onPress: () => router.push('/settings/about'),
    },
  ];

  return (
    <ScreenContainer>
      <Animated.View
        entering={FadeInDown.delay(30)
          .duration(400)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={styles.topRow}
      >
        <AppText style={styles.screenTitle}>Profile</AppText>
        <SpringPressable
          onPress={() => router.push('/settings')}
          accessibilityLabel="Open settings"
          scaleTo={0.9}
        >
          <View
            style={[
              styles.gearBtn,
              {
                backgroundColor: colors.primary,
                shadowColor: colors.primary,
              },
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
        style={styles.avatarBlock}
      >
        <View style={styles.avatarOuter}>
          <View
            style={[
              styles.avatarRing,
              {
                borderColor: colors.primary,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <Avatar
              name={user?.displayName ?? user?.email?.split('@')[0]}
              photoURL={user?.photoURL}
              size={84}
            />
          </View>
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Edit preferences"
            style={[
              styles.editBadge,
              {
                backgroundColor: colors.primary,
                borderColor: colors.background,
              },
            ]}
          >
            <Pencil color={colors.onPrimary} size={12} />
          </Pressable>
        </View>

        <AppText style={styles.nameText}>{displayName}</AppText>
        <AppText tone="muted" style={styles.emailText}>
          {user?.email ?? 'livia@mindos.app'}
        </AppText>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(110)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={styles.statsRow}
      >
        <View
          style={[
            styles.statCard,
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
              styles.statIconBox,
              {
                backgroundColor:
                  mode === 'dark' ? 'rgba(245, 197, 24, 0.14)' : '#FFE6D4',
              },
            ]}
          >
            <Flame color={mode === 'dark' ? '#F5C518' : '#FF9142'} size={20} />
          </View>
          <View>
            <AppText style={styles.statValue}>{bestStreak}</AppText>
            <AppText tone="muted" style={styles.statLabel}>
              Day Streak
            </AppText>
          </View>
        </View>

        <View
          style={[
            styles.statCard,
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
              styles.statIconBox,
              {
                backgroundColor:
                  mode === 'dark'
                    ? 'rgba(169, 139, 245, 0.16)'
                    : colors.accentSoft,
              },
            ]}
          >
            <Target
              color={mode === 'dark' ? colors.secondary : colors.primary}
              size={20}
            />
          </View>
          <View>
            <AppText style={styles.statValue}>{goalRate}%</AppText>
            <AppText tone="muted" style={styles.statLabel}>
              Goal Rate
            </AppText>
          </View>
        </View>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(150)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={[
          styles.menuCard,
          {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: colors.primary,
          },
        ]}
      >
        {menuRows.map((row, index) => {
          const Icon = row.icon;
          return (
            <Pressable
              key={row.label}
              onPress={row.onPress}
              accessibilityRole="button"
              style={[
                styles.menuRow,
                index < menuRows.length - 1
                  ? {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }
                  : undefined,
              ]}
            >
              <Icon color={colors.primary} size={18} />
              <AppText style={styles.menuLabel}>{row.label}</AppText>
              {row.value ? (
                <AppText tone="muted" style={styles.menuValue}>
                  {row.value}
                </AppText>
              ) : null}
              <ChevronRight color={colors.muted} size={16} />
            </Pressable>
          );
        })}
      </Animated.View>

      {error ? (
        <AppText tone="danger" accessibilityRole="alert" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}

      <Animated.View
        entering={FadeInDown.delay(190)
          .duration(420)
          .springify()
          .reduceMotion(ReduceMotion.System)}
      >
        <SpringPressable
          onPress={() => void logout()}
          disabled={isSubmitting}
          accessibilityLabel="Sign Out"
          scaleTo={0.97}
        >
          <View style={styles.signOutBtn}>
            <AppText style={styles.signOutText}>
              {isSubmitting ? 'Signing out...' : 'Sign Out'}
            </AppText>
          </View>
        </SpringPressable>
      </Animated.View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  gearBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  avatarBlock: {
    alignItems: 'center',
  },
  avatarOuter: {
    position: 'relative',
  },
  avatarRing: {
    borderRadius: 999,
    borderWidth: 2.5,
    padding: 3,
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameText: {
    marginTop: 12,
    fontSize: 21,
    fontWeight: '700',
  },
  emailText: {
    marginTop: 2,
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    padding: 14,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
  },
  menuCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuLabel: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '500',
  },
  menuValue: {
    marginRight: 6,
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    fontSize: 13,
  },
  signOutBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFE8EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    color: '#E11D48',
    fontSize: 14,
    fontWeight: '700',
  },
});
