import { Pressable, View } from 'react-native';
import { useState } from 'react';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import {
  CalendarClock,
  Check,
  ChevronDown,
  Flag,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { TaskEditorModal } from '@/features/tasks/components/TaskEditorModal';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { SpringPressable } from '@/components/common/SpringPressable';
import { RowSkeleton } from '@/components/common/RowSkeleton';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import type { TaskPriority } from '@/features/tasks/types/task.types';
import { useTaskStore } from '@/stores/taskStore';
import { confirmAction } from '@/stores/feedbackStore';
import { useThemeColors } from '@/theme/useThemeColors';

function formatDueDate(value?: string, time?: string): string | null {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  const label = date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  return time ? `${label} at ${time}` : label;
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export default function TaskDetailsScreen() {
  const [editorVisible, setEditorVisible] = useState(false);
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const task = useTaskStore((state) =>
    state.tasks.find((item) => item.id === id),
  );
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const updateTask = useTaskStore((state) => state.updateTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const isLoading = useTaskStore((state) => state.isLoading);
  const error = useTaskStore((state) => state.error);
  const { colors } = useThemeColors();
  const completed = task?.status === 'completed';

  const priorityColors: Record<TaskPriority, string> = {
    low: colors.secondary,
    medium: colors.warning,
    high: colors.danger,
  };

  const priorityColor = task ? priorityColors[task.priority] : colors.primary;

  const handleDelete = () => {
    if (!task) return;
    confirmAction({
      title: 'Delete task?',
      message: `“${task.title}” will be permanently deleted. This can't be undone.`,
      confirmLabel: 'Delete task',
      destructive: true,
      successMessage: 'Task deleted',
      onConfirm: async () => {
        const deleted = await deleteTask(task.id);
        if (deleted) router.back();
        return deleted;
      },
    });
  };

  return (
    <ScreenContainer
      edges={['top', 'left', 'right', 'bottom']}
      contentClassName="justify-end pb-3"
    >
      <Stack.Screen
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
          gestureEnabled: true,
        }}
      />
      <SpringPressable
        onPress={() => router.back()}
        accessibilityLabel="Close task details"
        scaleTo={0.9}
        containerClassName="self-center mb-4"
      >
        <View
          className="h-10 w-10 items-center justify-center rounded-full border"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <ChevronDown color={colors.textSecondary} size={20} />
        </View>
      </SpringPressable>

      {task ? (
        <View
          className="overflow-hidden rounded-xl border"
          style={{
            borderColor:
              colors.border,
          }}
        >
          <View style={[{ padding: 24 }, { backgroundColor: colors.surface }]}>
            <View className="flex-row items-center justify-between">
              <View
                className="flex-row items-center gap-2 rounded-full px-3 py-1.5"
                style={{ backgroundColor: colors.surfaceSecondary }}
              >
                <View
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: priorityColor }}
                />
                <AppText
                  tone="secondary"
                  className="text-xs font-semibold"
                >
                  {task.priority} priority
                </AppText>
              </View>
              <AppText tone="muted" className="text-xs font-medium">
                TASK / {task.id.slice(-5)}
              </AppText>
            </View>

            <Pressable
              onPress={() => setEditorVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Edit task details"
              className="mt-5 h-10 flex-row items-center justify-center gap-2 self-start rounded-full border px-4"
              style={{ borderColor: colors.border }}
            >
              <Pencil color={colors.textSecondary} size={14} />
              <AppText tone="secondary" className="text-xs font-semibold">
                Edit details
              </AppText>
            </Pressable>

            <AppText
              className={`mt-4 text-[28px] font-bold leading-9 tracking-[-1px] ${completed ? 'line-through opacity-60' : ''}`}
            >
              {task.title}
            </AppText>
            {task.description ? (
              <AppText tone="secondary" className="mt-3 text-sm leading-6">
                {task.description}
              </AppText>
            ) : null}

            <View className="mt-5">
              <AppText
                tone="muted"
                className="mb-2 text-xs font-semibold"
              >
                Priority level
              </AppText>
              <View className="flex-row gap-2">
                {PRIORITIES.map((item) => {
                  const active = task.priority === item;
                  const pColor = priorityColors[item];
                  return (
                    <Pressable
                      key={item}
                      onPress={() => void updateTask(task.id, { priority: item })}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border py-2.5"
                      style={{
                        backgroundColor: active
                          ? colors.surfaceSecondary
                          : colors.surface,
                        borderColor: active ? pColor : colors.border,
                      }}
                    >
                      <Flag color={pColor} size={12} />
                      <AppText
                        style={{ color: active ? colors.text : colors.muted }}
                        className="text-xs font-semibold capitalize"
                      >
                        {item}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              className="mt-4 flex-row items-center gap-3 rounded-xl border p-4"
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
              }}
            >
              <View
                className="h-10 w-10 items-center justify-center rounded-lg"
                style={{ backgroundColor: colors.accentSoft }}
              >
                <CalendarClock color={colors.primary} size={18} />
              </View>
              <View className="flex-1">
                <AppText
                  tone="muted"
                  className="text-xs font-semibold"
                >
                  Due
                </AppText>
                <AppText className="mt-0.5 text-sm font-medium">
                  {formatDueDate(task.dueDate, task.dueTime) ?? 'Whenever you’re ready'}
                </AppText>
              </View>
            </View>
            <AppText tone="muted" className="mt-3 text-xs">
              {task.category}
              {task.reminder ? ' · Reminder on' : ''}
            </AppText>
            {error ? (
              <AppText tone="danger" accessibilityRole="alert" className="mt-3 text-xs">
                {error}
              </AppText>
            ) : null}

            <AppButton
              title={completed ? 'Move back to open' : 'Mark complete'}
              variant={completed ? 'secondary' : 'primary'}
              fullWidth
              onPress={() => void toggleTask(task.id)}
              className="mt-6 rounded-lg"
            />

            <SpringPressable
              onPress={handleDelete}
              accessibilityLabel="Delete task"
              scaleTo={0.96}
              containerClassName="mt-2"
            >
              <View className="h-12 flex-row items-center justify-center gap-2 rounded-lg">
                <Trash2 color={colors.danger} size={15} />
                <AppText tone="danger" className="text-sm font-semibold">
                  Delete task
                </AppText>
              </View>
            </SpringPressable>

            <View className="mt-2 flex-row items-center justify-center gap-2">
              <Check
                color={completed ? colors.secondary : colors.muted}
                size={13}
              />
              <AppText tone="muted" className="text-xs">
                {completed ? 'Completed' : 'A small step still counts'}
              </AppText>
            </View>
          </View>
        </View>
      ) : isLoading ? (
        <RowSkeleton rows={3} label="Loading task" />
      ) : (
        <View
          className="items-center rounded-xl border p-7"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <AppText className="text-xl font-semibold">This task is gone</AppText>
          <AppText tone="muted" className="mt-2 text-center text-sm">
            It may have been deleted or is no longer available on this device.
          </AppText>
          <AppButton
            title="Back to tasks"
            onPress={() => router.back()}
            className="mt-5"
          />
        </View>
      )}
      <TaskEditorModal
        visible={editorVisible}
        task={task}
        onClose={() => setEditorVisible(false)}
      />
    </ScreenContainer>
  );
}
