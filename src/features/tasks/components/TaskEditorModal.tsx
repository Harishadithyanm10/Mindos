import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Check, Clock3, X } from 'lucide-react-native';
import type {
  Task,
  TaskPriority,
  TaskStatus,
} from '@/features/tasks/types/task.types';
import { useTaskStore } from '@/stores/taskStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { AppText } from '@/components/ui/AppText';

interface TaskEditorModalProps {
  visible: boolean;
  task?: Task;
  onClose: () => void;
}

const priorities: TaskPriority[] = ['high', 'medium', 'low'];
const categories = ['Personal', 'Work', 'Health', 'Study', 'Other'];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function isValidDate(value: string): boolean {
  if (!datePattern.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <AppText
      tone="muted"
      className="mb-2 text-xs font-semibold"
    >
      {children}
    </AppText>
  );
}

export function TaskEditorModal({
  visible,
  task,
  onClose,
}: TaskEditorModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <TaskEditorForm
        key={`${task?.id ?? 'new'}-${visible ? 'open' : 'closed'}`}
        visible={visible}
        task={task}
        onClose={onClose}
        bottomInset={insets.bottom}
      />
    </Modal>
  );
}

function TaskEditorForm({
  visible,
  task,
  onClose,
  bottomInset,
}: TaskEditorModalProps & { bottomInset: number }) {
  const { colors } = useThemeColors();
  const addTask = useTaskStore((state) => state.addTask);
  const updateTask = useTaskStore((state) => state.updateTask);
  const isAdding = useTaskStore((state) => state.isAdding);
  const pendingTaskIds = useTaskStore((state) => state.pendingTaskIds);
  const storeError = useTaskStore((state) => state.error);
  const clearError = useTaskStore((state) => state.clearError);
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? 'medium',
  );
  const [category, setCategory] = useState(task?.category ?? 'Personal');
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '');
  const [dueTime, setDueTime] = useState(task?.dueTime ?? '');
  const [reminder, setReminder] = useState(task?.reminder ?? false);
  const [status, setStatus] = useState<TaskStatus>(
    task?.status ?? 'pending',
  );
  const [formError, setFormError] = useState<string | null>(null);
  const submitting = useRef(false);
  const isSaving = task
    ? pendingTaskIds.includes(task.id)
    : isAdding;

  useEffect(() => {
    if (visible) clearError();
  }, [clearError, visible]);

  const validate = (): string | null => {
    if (!title.trim()) return 'A task title is required.';
    if (title.trim().length > 160) return 'Keep the title under 160 characters.';
    if (description.trim().length > 3000) {
      return 'Keep the description under 3,000 characters.';
    }
    if (dueDate && !isValidDate(dueDate)) {
      return 'Enter a real date in YYYY-MM-DD format.';
    }
    if (dueTime && !timePattern.test(dueTime)) {
      return 'Enter a 24-hour time in HH:MM format.';
    }
    if (dueTime && !dueDate) return 'Choose a date before adding a time.';
    if (reminder && (!dueDate || !dueTime)) {
      return 'A reminder needs both a due date and time.';
    }
    return null;
  };

  const handleSave = async () => {
    if (submitting.current || isSaving) return;
    clearError();
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    submitting.current = true;
    setFormError(null);
    const input = {
      title: title.trim(),
      description: description.trim(),
      priority,
      category,
      dueDate: dueDate || null,
      dueTime: dueTime || null,
      reminder,
      status,
    };

    try {
      const saved = task
        ? await updateTask(task.id, input)
        : await addTask(input);
      if (saved) onClose();
    } finally {
      submitting.current = false;
    }
  };

  const priorityColor = (value: TaskPriority) =>
    value === 'high'
      ? colors.danger
      : value === 'medium'
        ? colors.warning
        : colors.secondary;
  const inputStyle = {
    color: colors.text,
    backgroundColor: colors.background,
    borderColor: colors.border,
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-end"
      style={{ backgroundColor: colors.overlay }}
    >
      <Pressable
        onPress={onClose}
        accessibilityLabel="Dismiss task editor"
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
      />
      <SafeAreaView
        edges={['bottom']}
        className="overflow-hidden rounded-t-xl"
        style={{
          maxHeight: '94%',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          paddingBottom: Math.max(bottomInset, 12),
        }}
      >
        <View
          className="px-5 pt-5"
        >
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <AppText className="mt-1 text-xl font-semibold">
                {task ? 'Edit task' : 'New task'}
              </AppText>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close task editor"
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.surfaceSecondary }}
            >
              <X color={colors.textSecondary} size={17} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }}
        >
          <FieldLabel>Title *</FieldLabel>
          <TextInput
            autoFocus={visible && !task}
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              setFormError(null);
            }}
            placeholder="What needs your attention?"
            placeholderTextColor={colors.muted}
            returnKeyType="next"
            maxLength={160}
            accessibilityLabel="Task title"
            style={inputStyle}
            className="h-12 rounded-lg border px-4 text-sm"
          />

          <View className="mt-4">
            <FieldLabel>Description</FieldLabel>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Add a few useful details..."
              placeholderTextColor={colors.muted}
              multiline
              maxLength={3000}
              textAlignVertical="top"
              accessibilityLabel="Task description"
              style={[inputStyle, { minHeight: 76 }]}
              className="rounded-xl border px-4 py-3 text-sm leading-5"
            />
          </View>

          <View className="mt-4">
            <FieldLabel>Priority</FieldLabel>
            <View className="flex-row gap-2">
              {priorities.map((value) => {
                const active = priority === value;
                const color = priorityColor(value);
                return (
                  <Pressable
                    key={value}
                    onPress={() => setPriority(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className="h-10 flex-1 flex-row items-center justify-center gap-2 rounded-lg border"
                    style={{
                      backgroundColor: active
                        ? colors.surfaceSecondary
                        : 'transparent',
                      borderColor: active ? color : colors.border,
                    }}
                  >
                    <View
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <AppText
                      tone={active ? 'primary' : 'muted'}
                      className="text-xs font-semibold capitalize"
                    >
                      {value}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="mt-4">
            <FieldLabel>Category</FieldLabel>
            <View className="flex-row flex-wrap gap-2">
              {categories.map((value) => {
                const active = category === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setCategory(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className="rounded-full border px-3 py-2"
                    style={{
                      backgroundColor: active
                        ? colors.accentSoft
                        : 'transparent',
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <AppText
                      tone={active ? 'primary' : 'muted'}
                      className="text-xs font-medium"
                    >
                      {value}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="mt-4 flex-row gap-3">
            <View className="min-w-0 flex-1">
              <FieldLabel>Due date</FieldLabel>
              <View
                className="h-12 flex-row items-center gap-2 rounded-lg border px-3"
                style={inputStyle}
              >
                <CalendarDays color={colors.muted} size={15} />
                <TextInput
                  value={dueDate}
                  onChangeText={(value) => {
                    setDueDate(value);
                    setFormError(null);
                  }}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  accessibilityLabel="Due date"
                  style={{ color: colors.text, flex: 1, fontSize: 12 }}
                />
              </View>
            </View>
            <View className="min-w-0 flex-1">
              <FieldLabel>Due time</FieldLabel>
              <View
                className="h-12 flex-row items-center gap-2 rounded-lg border px-3"
                style={inputStyle}
              >
                <Clock3 color={colors.muted} size={15} />
                <TextInput
                  value={dueTime}
                  onChangeText={(value) => {
                    setDueTime(value);
                    setFormError(null);
                  }}
                  placeholder="HH:MM"
                  placeholderTextColor={colors.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  accessibilityLabel="Due time"
                  style={{ color: colors.text, flex: 1, fontSize: 12 }}
                />
              </View>
            </View>
          </View>

          <View
            className="mt-4 flex-row items-center justify-between rounded-xl border px-4 py-3"
            style={{
              backgroundColor: colors.background,
              borderColor: colors.border,
            }}
          >
            <View className="flex-1 pr-3">
              <AppText className="text-sm font-semibold">Reminder</AppText>
              <AppText tone="muted" className="mt-1 text-xs">
                Keep a reminder with this task.
              </AppText>
            </View>
            <Pressable
              onPress={() => {
                setReminder((value) => !value);
                setFormError(null);
              }}
              accessibilityRole="switch"
              accessibilityState={{ checked: reminder }}
              accessibilityLabel="Task reminder"
              className="h-8 w-14 justify-center rounded-full px-1"
              style={{
                backgroundColor: reminder
                  ? colors.primary
                  : colors.surfaceSecondary,
              }}
            >
              <View
                className="h-6 w-6 items-center justify-center rounded-full"
                style={{
                  alignSelf: reminder ? 'flex-end' : 'flex-start',
                  backgroundColor: reminder ? colors.onPrimary : colors.muted,
                }}
              >
                {reminder ? (
                  <Check color={colors.primary} size={13} strokeWidth={2.8} />
                ) : null}
              </View>
            </Pressable>
          </View>

          <View className="mt-4">
            <FieldLabel>Status</FieldLabel>
            <View className="flex-row gap-2">
              {(
                [
                  ['pending', 'To do'],
                  ['completed', 'Completed'],
                ] as const
              ).map(([value, label]) => {
                const active = status === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setStatus(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className="h-10 flex-1 flex-row items-center justify-center gap-2 rounded-lg border"
                    style={{
                      backgroundColor: active
                        ? colors.accentSoft
                        : 'transparent',
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    {value === 'completed' ? (
                      <Check
                        color={active ? colors.primary : colors.muted}
                        size={14}
                      />
                    ) : null}
                    <AppText
                      tone={active ? 'primary' : 'muted'}
                      className="text-xs font-semibold"
                    >
                      {label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {formError || storeError ? (
            <AppText
              tone="danger"
              accessibilityRole="alert"
              className="mt-3 text-xs leading-5"
            >
              {formError ?? storeError}
            </AppText>
          ) : null}

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            accessibilityRole="button"
            className="mt-5 h-12 flex-row items-center justify-center gap-2 rounded-lg"
            style={{
              backgroundColor: colors.primary,
              opacity: isSaving ? 0.7 : 1,
            }}
          >
            {isSaving ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : null}
            <AppText tone="inverse" className="font-semibold">
              {task ? 'Save changes' : 'Add task'}
            </AppText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
