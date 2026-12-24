import { forwardRef, useImperativeHandle } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Hourglass, Pause, Play } from 'lucide-react-native';
import { AnimatedProgressBar } from '@/components/common/AnimatedProgressBar';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useFocusStore } from '@/stores/focusStore';
import type { FocusSessionType } from '@/features/focus/types/focus.types';
import { useThemeColors } from '@/theme/useThemeColors';

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function sessionLabel(type: FocusSessionType): string {
  if (type === 'shortBreak') return 'Short break';
  if (type === 'longBreak') return 'Long break';
  return 'Focus session';
}

export interface FocusTimerHandle {
  start: () => void;
}

interface FocusTimerCardProps {
  duration: number;
}

export const FocusTimerCard = forwardRef<
  FocusTimerHandle,
  FocusTimerCardProps
>(function FocusTimerCard({ duration }, ref) {
  const { colors } = useThemeColors();
  const activeSession = useFocusStore((state) => state.activeSession);
  const isStarting = useFocusStore((state) => state.isStarting);
  const isMutating = useFocusStore((state) => state.isMutating);
  const startSession = useFocusStore((state) => state.startSession);
  const pauseSession = useFocusStore((state) => state.pauseSession);
  const resumeSession = useFocusStore((state) => state.resumeSession);
  useImperativeHandle(
    ref,
    () => ({
      start: () => {
        void startSession('focus', duration * 60);
      },
    }),
    [duration, startSession],
  );

  const running = activeSession?.status === 'running';
  const remaining = activeSession?.remainingSeconds ?? duration * 60;
  const progress = activeSession
    ? (activeSession.duration - remaining) / activeSession.duration
    : 0;
  const isBusy = isStarting || isMutating;
  const toggleSession = () => {
    if (!activeSession) {
      void startSession('focus', duration * 60);
    } else if (running) {
      void pauseSession();
    } else {
      void resumeSession();
    }
  };

  return (
    <AppCard padding="md">
      <View className="mb-3 flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <Hourglass color={colors.secondary} size={20} />
          <View className="min-w-0 flex-1">
            <AppText className="text-sm font-semibold">
              {activeSession ? sessionLabel(activeSession.type) : 'Focus session'}
            </AppText>
            <AppText tone="secondary" className="mt-0.5 text-xs">
              {activeSession?.status === 'running'
                ? 'In progress'
                : activeSession?.status === 'paused'
                  ? 'Paused'
                  : `${duration} minutes`}
            </AppText>
          </View>
        </View>
        <AppText
          accessibilityLabel={`${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds remaining`}
          className="text-lg font-semibold tracking-tight"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatTime(remaining)}
        </AppText>
      </View>

      <AnimatedProgressBar progress={progress} color={colors.primary} height={4} />

      <View className="mt-4 flex-row items-center gap-2">
        <View className="flex-1">
          <AppButton
            title={running ? 'Pause' : activeSession ? 'Resume' : 'Start focus'}
            icon={running ? Pause : Play}
            loading={isBusy}
            fullWidth
            onPress={toggleSession}
            accessibilityLabel={
              running
                ? 'Pause focus session'
                : activeSession
                  ? 'Resume focus session'
                  : 'Start focus session'
            }
          />
        </View>
        <AppButton
          title="Open"
          icon={ArrowRight}
          variant="outline"
          onPress={() => router.push('/focus')}
          accessibilityLabel="Open focus room"
        />
      </View>
    </AppCard>
  );
});
