import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  View
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withSpring
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react-native';
import { EmptyState } from '@/components/common/EmptyState';
import { RowSkeleton } from '@/components/common/RowSkeleton';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import type { FocusSessionType } from '@/features/focus/types/focus.types';
import { useFocusStore } from '@/stores/focusStore';
import { focusDurationOptions, useSettingsStore } from '@/stores/settingsStore';
import { useTaskStore } from '@/stores/taskStore';
import { confirmAction } from '@/stores/feedbackStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { dateKeyFromValue, getLocalDateKey } from '@/utils/dates';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_SIZE = 244;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const sessionOptions: { type: FocusSessionType; title: string; minutes: number }[] = [
  { type: 'focus', title: 'Focus', minutes: 25 },
  { type: 'shortBreak', title: 'Short break', minutes: 5 },
  { type: 'longBreak', title: 'Long break', minutes: 15 },
];

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

function formatSessionType(type: FocusSessionType): string {
  if (type === 'shortBreak') return 'Short break';
  if (type === 'longBreak') return 'Long break';
  return 'Focus';
}

export default function FocusScreen() {
  const { colors } = useThemeColors();
  const sessions = useFocusStore((state) => state.sessions);
  const activeSession = useFocusStore((state) => state.activeSession);
  const isLoading = useFocusStore((state) => state.isLoading);
  const isStarting = useFocusStore((state) => state.isStarting);
  const isMutating = useFocusStore((state) => state.isMutating);
  const error = useFocusStore((state) => state.error);
  const clearError = useFocusStore((state) => state.clearError);
  const startSession = useFocusStore((state) => state.startSession);
  const pauseSession = useFocusStore((state) => state.pauseSession);
  const resumeSession = useFocusStore((state) => state.resumeSession);
  const resetSession = useFocusStore((state) => state.resetSession);
  const tasks = useTaskStore((state) => state.tasks);
  const focusDuration = useSettingsStore((state) => state.focusDuration);
  const setFocusDuration = useSettingsStore(
    (state) => state.setFocusDuration,
  );
  const [selectedType, setSelectedType] = useState<FocusSessionType>('focus');
  const [relatedTaskId, setRelatedTaskId] = useState<string | null>(null);
  const selectedSession = sessionOptions.find(
    (option) => option.type === selectedType,
  );
  const durationSeconds =
    selectedType === 'focus'
      ? focusDuration * 60
      : (selectedSession?.minutes ?? 25) * 60;
  const currentDuration = activeSession?.duration ?? durationSeconds;
  const remainingSeconds =
    activeSession?.remainingSeconds ?? durationSeconds;
  const progress =
    currentDuration > 0
      ? Math.min(
          1,
          Math.max(0, (currentDuration - remainingSeconds) / currentDuration),
        )
      : 0;
  const animatedProgress = useSharedValue(progress);
  const todayKey = getLocalDateKey(new Date());
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - 6);
  const weekStartKey = getLocalDateKey(weekStart);

  useEffect(() => {
    animatedProgress.value = withSpring(progress, {
      damping: 20,
      stiffness: 100,
      reduceMotion: ReduceMotion.System,
    });
  }, [animatedProgress, progress]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - animatedProgress.value),
  }));

  const focusStats = useMemo(() => {
    const focusSessions = sessions.filter((session) => session.type === 'focus');
    let todayDuration = 0;
    let weekDuration = 0;
    let todaySessions = 0;
    let weekSessions = 0;

    for (const session of focusSessions) {
      if (session.id === activeSession?.id) continue;
      const sessionDate = dateKeyFromValue(session.startedAt);
      if (!sessionDate || session.status === 'abandoned') continue;
      if (sessionDate === todayKey) {
        todayDuration += session.actualDuration;
        if (session.status === 'completed') todaySessions += 1;
      }
      if (sessionDate >= weekStartKey) {
        weekDuration += session.actualDuration;
        if (session.status === 'completed') weekSessions += 1;
      }
    }

    if (activeSession?.type === 'focus') {
      const activeDate = dateKeyFromValue(activeSession.startedAt);
      const elapsed = activeSession.duration - activeSession.remainingSeconds;
      if (activeDate === todayKey) todayDuration += elapsed;
      if (activeDate && activeDate >= weekStartKey) weekDuration += elapsed;
    }

    return { todayDuration, weekDuration, todaySessions, weekSessions };
  }, [activeSession, sessions, todayKey, weekStartKey]);

  const recentSessions = sessions.slice(0, 8);
  const pendingTasks = tasks.filter((task) => task.status === 'pending').slice(0, 5);
  const isBusy = isStarting || isMutating;
  const ringPercentage = Math.round(progress * 100);

  const startOrResume = () => {
    clearError();
    if (activeSession?.status === 'paused') {
      void resumeSession();
    } else if (!activeSession) {
      void startSession(selectedType, durationSeconds, relatedTaskId);
    }
  };

  const confirmReset = () => {
    confirmAction({
      title: 'Reset this session?',
      message: 'This session will be saved as abandoned and removed from the timer.',
      confirmLabel: 'Reset session',
      cancelLabel: 'Keep session',
      destructive: true,
      onConfirm: async () => {
        await resetSession();
      },
    });
  };

  const changeDuration = (amount: number) => {
    setFocusDuration(focusDuration + amount);
  };

  return (
    <ScreenContainer>
      <Animated.View
        className="flex-row items-center justify-between"
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-10 w-10 items-center justify-center rounded-full border"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <ArrowLeft color={colors.text} size={18} />
        </Pressable>
        <AppText
          tone="muted"
          className="text-xs font-semibold"
        >
          Focus room
        </AppText>
        <View className="h-10 w-10 items-center justify-center rounded-full">
          <Timer color={colors.secondary} size={18} />
        </View>
      </Animated.View>

      <Animated.View
        className="items-center pt-2"
      >
        <AppText className="text-3xl font-bold tracking-tight">
          Make room for focus
        </AppText>
        <AppText tone="muted" className="mt-1 text-center text-sm">
          One intentional block at a time.
        </AppText>
      </Animated.View>

      <View className="flex-row gap-2">
        {sessionOptions.map((option) => {
          const selected =
            activeSession?.type === option.type ||
            (!activeSession && selectedType === option.type);
          return (
            <Pressable
              key={option.type}
              onPress={() => {
                if (!activeSession) setSelectedType(option.type);
              }}
              disabled={Boolean(activeSession)}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled: Boolean(activeSession) }}
              className="min-h-11 flex-1 items-center justify-center rounded-lg border px-2"
              style={{
                backgroundColor: selected ? colors.accentSoft : colors.surface,
                borderColor: selected ? colors.primary : colors.border,
                opacity: activeSession ? 0.8 : 1,
              }}
            >
              <AppText
                tone={selected ? 'primary' : 'muted'}
                className="text-xs font-semibold"
              >
                {option.title}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {selectedType === 'focus' && !activeSession ? (
        <View
          className="flex-row items-center justify-between rounded-xl border px-4 py-3"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <View>
            <AppText className="text-sm font-semibold">Session length</AppText>
            <AppText tone="muted" className="mt-0.5 text-xs">
              Customize from 1 to 180 minutes
            </AppText>
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => changeDuration(-5)}
              accessibilityRole="button"
              accessibilityLabel="Decrease focus duration by five minutes"
              className="h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: colors.surfaceSecondary }}
            >
              <ChevronDown color={colors.textSecondary} size={16} />
            </Pressable>
            <AppText className="w-16 text-center text-sm font-bold tabular-nums">
              {focusDuration} min
            </AppText>
            <Pressable
              onPress={() => changeDuration(5)}
              accessibilityRole="button"
              accessibilityLabel="Increase focus duration by five minutes"
              className="h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: colors.surfaceSecondary }}
            >
              <ChevronUp color={colors.textSecondary} size={16} />
            </Pressable>
          </View>
        </View>
      ) : null}

      {selectedType === 'focus' && !activeSession ? (
        <View className="flex-row flex-wrap gap-2">
          {focusDurationOptions.map((minutes) => {
            const selected = focusDuration === minutes;
            return (
              <Pressable
                key={minutes}
                onPress={() => setFocusDuration(minutes)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                className="rounded-full border px-3 py-2"
                style={{
                  backgroundColor: selected ? colors.surfaceSecondary : 'transparent',
                  borderColor: selected ? colors.secondary : colors.border,
                }}
              >
                <AppText
                  tone={selected ? 'secondary' : 'muted'}
                  className="text-xs font-semibold"
                >
                  {minutes} min
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Animated.View
        className="items-center rounded-xl border px-5 pb-5 pt-6"
        style={{
          backgroundColor: colors.surface,
          borderColor: activeSession?.status === 'running' ? colors.primary : colors.border,
        }}
      >
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: ringPercentage }}
          accessibilityLabel={`${ringPercentage}% of session elapsed`}
          style={{ width: RING_SIZE, height: RING_SIZE }}
        >
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke={colors.surfaceSecondary}
              strokeWidth={RING_STROKE}
            />
            <AnimatedCircle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke={colors.primary}
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              animatedProps={ringProps}
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          </Svg>
          <View className="absolute inset-0 items-center justify-center">
            <AppText tone="muted" className="text-xs font-semibold">
              {activeSession
                ? formatSessionType(activeSession.type)
                : formatSessionType(selectedType)}
            </AppText>
            <AppText
              className="mt-2 text-[48px] font-bold tabular-nums tracking-[-2px]"
              accessibilityLabel={`${Math.floor(remainingSeconds / 60)} minutes ${remainingSeconds % 60} seconds remaining`}
            >
              {formatTime(remainingSeconds)}
            </AppText>
            <AppText tone="muted" className="mt-1 text-xs">
              {activeSession?.status === 'paused'
                ? 'Paused'
                : activeSession
                  ? 'Stay with this moment'
                  : `${Math.round(durationSeconds / 60)} minute session`}
            </AppText>
          </View>
        </View>

        <View className="mt-4 w-full flex-row gap-3">
          {activeSession?.status === 'running' ? (
            <Pressable
              onPress={() => void pauseSession()}
              disabled={isBusy}
              accessibilityRole="button"
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-lg"
              style={{ backgroundColor: colors.primary, opacity: isBusy ? 0.65 : 1 }}
            >
              <Pause color={colors.onPrimary} size={17} fill={colors.onPrimary} />
              <AppText tone="inverse" className="font-semibold">
                Pause
              </AppText>
            </Pressable>
          ) : activeSession?.status === 'paused' ? (
            <Pressable
              onPress={startOrResume}
              disabled={isBusy}
              accessibilityRole="button"
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-lg"
              style={{ backgroundColor: colors.primary, opacity: isBusy ? 0.65 : 1 }}
            >
              <Play color={colors.onPrimary} size={17} fill={colors.onPrimary} />
              <AppText tone="inverse" className="font-semibold">
                Resume session
              </AppText>
            </Pressable>
          ) : (
            <Pressable
              onPress={startOrResume}
              disabled={isBusy || isLoading}
              accessibilityRole="button"
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-lg"
              style={{ backgroundColor: colors.primary, opacity: isBusy ? 0.65 : 1 }}
            >
              <Play color={colors.onPrimary} size={17} fill={colors.onPrimary} />
              <AppText tone="inverse" className="font-semibold">
                {isStarting ? 'Starting…' : 'Start session'}
              </AppText>
            </Pressable>
          )}
          {activeSession ? (
            <Pressable
              onPress={confirmReset}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityLabel="Reset current focus session"
              className="h-12 w-12 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: colors.surfaceSecondary,
                borderColor: colors.border,
              }}
            >
              <RotateCcw color={colors.textSecondary} size={17} />
            </Pressable>
          ) : null}
        </View>
      </Animated.View>

      {!activeSession && pendingTasks.length ? (
        <View>
          <View className="mb-2 flex-row items-center justify-between">
            <AppText className="text-sm font-semibold">Focus on a task</AppText>
            <AppText tone="muted" className="text-xs">
              Optional
            </AppText>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row gap-2">
              {pendingTasks.map((task) => {
                const selected = relatedTaskId === task.id;
                return (
                  <Pressable
                    key={task.id}
                    onPress={() =>
                      setRelatedTaskId(selected ? null : task.id)
                    }
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    className="max-w-56 flex-row items-center gap-2 rounded-xl border px-3 py-2.5"
                    style={{
                      backgroundColor: selected
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    }}
                  >
                    {selected ? (
                      <Check color={colors.primary} size={13} />
                    ) : (
                      <Clock3 color={colors.muted} size={13} />
                    )}
                    <AppText
                      tone={selected ? 'primary' : 'secondary'}
                      className="text-xs"
                      numberOfLines={1}
                    >
                      {task.title}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {error ? (
        <Pressable
          onPress={clearError}
          accessibilityRole="button"
          accessibilityLabel="Dismiss focus error"
          className="rounded-xl border px-4 py-3"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.danger,
          }}
        >
          <AppText tone="danger" accessibilityRole="alert" className="text-xs leading-5">
            {error}
          </AppText>
        </Pressable>
      ) : null}

      <View>
        <View className="mb-3 flex-row items-center justify-between">
          <View>
            <AppText className="text-lg font-semibold">Your focus</AppText>
            <AppText tone="muted" className="mt-0.5 text-xs">
              A quiet record of your deep work.
            </AppText>
          </View>
          <Timer color={colors.secondary} size={18} />
        </View>
        <View className="mb-3 flex-row gap-3">
          {[
            {
              label: 'Today',
              value: formatDuration(focusStats.todayDuration),
              detail: `${focusStats.todaySessions} sessions`,
            },
            {
              label: 'Last 7 days',
              value: formatDuration(focusStats.weekDuration),
              detail: `${focusStats.weekSessions} sessions`,
            },
          ].map((stat) => (
            <View
              key={stat.label}
              className="flex-1 rounded-xl border p-3"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <AppText tone="muted" className="text-xs">
                {stat.label}
              </AppText>
              <AppText className="mt-1 text-lg font-bold">
                {stat.value}
              </AppText>
              <AppText tone="muted" className="mt-0.5 text-xs">
                {stat.detail}
              </AppText>
            </View>
          ))}
        </View>

        {recentSessions.length ? (
          <View
            className="overflow-hidden rounded-xl border"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
            }}
          >
            {recentSessions.map((session, index) => {
              const isCompleted = session.status === 'completed';
              return (
                <View
                  key={session.id}
                  className="flex-row items-center gap-3 px-4 py-3"
                  style={
                    index < recentSessions.length - 1
                      ? { borderBottomWidth: 1, borderBottomColor: colors.border }
                      : undefined
                  }
                >
                  <View
                    className="h-9 w-9 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: isCompleted
                        ? colors.accentSoft
                        : colors.surfaceSecondary,
                    }}
                  >
                    {isCompleted ? (
                      <Check color={colors.primary} size={15} />
                    ) : (
                      <Clock3 color={colors.muted} size={15} />
                    )}
                  </View>
                  <View className="min-w-0 flex-1">
                    <AppText className="text-xs font-semibold">
                      {formatSessionType(session.type)}
                    </AppText>
                    <AppText tone="muted" className="mt-0.5 text-xs">
                      {new Date(session.startedAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                      {' · '}
                      {session.status}
                    </AppText>
                  </View>
                  <AppText tone="secondary" className="text-xs font-semibold">
                    {formatDuration(session.actualDuration)}
                  </AppText>
                </View>
              );
            })}
          </View>
        ) : isLoading ? (
          <RowSkeleton rows={3} label="Loading focus history" />
        ) : (
          <EmptyState
            icon={Timer}
            title="Your focus history starts here"
            description="Complete a session to see your progress build over time."
          />
        )}
      </View>
    </ScreenContainer>
  );
}
