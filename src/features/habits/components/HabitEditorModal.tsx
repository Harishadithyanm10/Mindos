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
import {
  BookOpen,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  Leaf,
  Moon,
  Sparkles,
  X,
} from 'lucide-react-native';
import type {
  Habit,
  HabitFrequency,
  HabitFrequencyType,
  HabitInput,
} from '@/features/habits/types/habit.types';
import {
  HABIT_CATEGORIES,
  HABIT_COLORS,
  HABIT_ICONS,
} from '@/features/habits/services/habitService';
import { useHabitStore } from '@/stores/habitStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { getLocalDateKey } from '@/utils/dates';
import { AppText } from '@/components/ui/AppText';

interface HabitEditorModalProps {
  visible: boolean;
  habit?: Habit;
  onClose: () => void;
}

const WEEKDAYS = [
  { label: 'S', name: 'Sunday', value: 0 },
  { label: 'M', name: 'Monday', value: 1 },
  { label: 'T', name: 'Tuesday', value: 2 },
  { label: 'W', name: 'Wednesday', value: 3 },
  { label: 'T', name: 'Thursday', value: 4 },
  { label: 'F', name: 'Friday', value: 5 },
  { label: 'S', name: 'Saturday', value: 6 },
];

const ICON_COMPONENTS = {
  droplets: Droplets,
  dumbbell: Dumbbell,
  'book-open': BookOpen,
  flame: Flame,
  heart: Heart,
  moon: Moon,
  sparkles: Sparkles,
  leaf: Leaf,
} as const;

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

export function HabitEditorModal({
  visible,
  habit,
  onClose,
}: HabitEditorModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <HabitEditorForm
        key={`${habit?.id ?? 'new'}-${visible ? 'open' : 'closed'}`}
        visible={visible}
        habit={habit}
        onClose={onClose}
        bottomInset={insets.bottom}
      />
    </Modal>
  );
}

function HabitEditorForm({
  visible,
  habit,
  onClose,
  bottomInset,
}: HabitEditorModalProps & { bottomInset: number }) {
  const { colors } = useThemeColors();
  const addHabit = useHabitStore((state) => state.addHabit);
  const updateHabit = useHabitStore((state) => state.updateHabit);
  const isSaving = useHabitStore((state) => state.isSaving);
  const pendingHabitIds = useHabitStore((state) => state.pendingHabitIds);
  const storeError = useHabitStore((state) => state.error);
  const clearError = useHabitStore((state) => state.clearError);
  const [name, setName] = useState(habit?.name ?? '');
  const [description, setDescription] = useState(habit?.description ?? '');
  const [icon, setIcon] = useState(habit?.icon ?? 'sparkles');
  const [category, setCategory] = useState(habit?.category ?? 'Personal');
  const [color, setColor] = useState(habit?.color ?? HABIT_COLORS[0]);
  const [frequencyType, setFrequencyType] = useState<HabitFrequencyType>(
    habit?.frequency.type ?? 'daily',
  );
  const [weekdays, setWeekdays] = useState<number[]>(
    habit?.frequency.weekdays ?? [],
  );
  const [intervalWeeks, setIntervalWeeks] = useState(
    String(habit?.frequency.intervalWeeks ?? 1),
  );
  const [target, setTarget] = useState(
    habit?.target === undefined ? '' : String(habit.target),
  );
  const [reminderTime, setReminderTime] = useState(habit?.reminderTime ?? '');
  const [startDate, setStartDate] = useState(
    habit?.startDate ?? getLocalDateKey(new Date()),
  );
  const [isActive, setIsActive] = useState(habit?.isActive ?? true);
  const [formError, setFormError] = useState<string | null>(null);
  const submitting = useRef(false);
  const isUpdating = habit ? pendingHabitIds.includes(habit.id) : false;

  useEffect(() => {
    if (visible) clearError();
  }, [clearError, visible]);

  const inputStyle = {
    color: colors.text,
    backgroundColor: colors.background,
    borderColor: colors.border,
  };

  const validate = (): string | null => {
    if (!name.trim()) return 'A habit name is required.';
    if (name.trim().length > 100) return 'Keep the name under 100 characters.';
    if (description.trim().length > 2000) {
      return 'Keep the description under 2,000 characters.';
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      return 'Enter a start date using YYYY-MM-DD.';
    }
    const [year, month, day] = startDate.split('-').map(Number);
    const parsedDate = new Date(year, month - 1, day);
    if (
      parsedDate.getFullYear() !== year ||
      parsedDate.getMonth() !== month - 1 ||
      parsedDate.getDate() !== day
    ) {
      return 'Enter a real start date.';
    }
    if (frequencyType !== 'daily' && weekdays.length === 0) {
      return 'Choose at least one weekday for this schedule.';
    }
    if (
      frequencyType === 'custom' &&
      (!/^\d{1,2}$/.test(intervalWeeks) ||
        Number(intervalWeeks) < 1 ||
        Number(intervalWeeks) > 52)
    ) {
      return 'Custom intervals must be between 1 and 52 weeks.';
    }
    if (target && (!/^\d+$/.test(target) || Number(target) < 1 || Number(target) > 10000)) {
      return 'The daily target must be a whole number from 1 to 10,000.';
    }
    if (reminderTime && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) {
      return 'Enter a reminder time in 24-hour HH:MM format.';
    }
    return null;
  };

  const handleSave = async () => {
    if (submitting.current || isSaving || isUpdating) return;
    clearError();
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    submitting.current = true;
    setFormError(null);
    const frequency: HabitFrequency = {
      type: frequencyType,
      weekdays: frequencyType === 'daily' ? [] : weekdays,
      ...(frequencyType === 'custom'
        ? { intervalWeeks: Number(intervalWeeks) }
        : {}),
    };
    const input: HabitInput = {
      name: name.trim(),
      description: description.trim(),
      icon,
      category,
      color,
      frequency,
      ...(target ? { target: Number(target) } : {}),
      ...(reminderTime ? { reminderTime } : {}),
      startDate,
      isActive,
    };

    try {
      const saved = habit
        ? await updateHabit(habit.id, input)
        : await addHabit(input);
      if (saved) onClose();
    } finally {
      submitting.current = false;
    }
  };

  const toggleWeekday = (weekday: number) => {
    setWeekdays((current) =>
      current.includes(weekday)
        ? current.filter((day) => day !== weekday)
        : [...current, weekday].sort((a, b) => a - b),
    );
    setFormError(null);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-end"
      style={{ backgroundColor: colors.overlay }}
    >
      <Pressable
        onPress={onClose}
        accessibilityLabel="Dismiss habit editor"
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
      />
      <SafeAreaView
        edges={['bottom']}
        className="overflow-hidden rounded-t-xl border"
        style={{
          maxHeight: '94%',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          paddingBottom: Math.max(bottomInset, 12),
        }}
      >
        <View
          className="px-5 pt-5"
        >
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <AppText className="mt-1 text-xl font-semibold">
                {habit ? 'Edit habit' : 'New habit'}
              </AppText>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close habit editor"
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
          <FieldLabel>Habit name *</FieldLabel>
          <TextInput
            autoFocus={visible && !habit}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setFormError(null);
            }}
            placeholder="What do you want to make a ritual?"
            placeholderTextColor={colors.muted}
            returnKeyType="next"
            maxLength={100}
            accessibilityLabel="Habit name"
            style={inputStyle}
            className="h-12 rounded-lg border px-4 text-sm"
          />

          <View className="mt-4">
            <FieldLabel>Description</FieldLabel>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="A little context for future you..."
              placeholderTextColor={colors.muted}
              multiline
              maxLength={2000}
              textAlignVertical="top"
              accessibilityLabel="Habit description"
              style={[inputStyle, { minHeight: 68 }]}
              className="rounded-xl border px-4 py-3 text-sm leading-5"
            />
          </View>

          <View className="mt-4">
            <FieldLabel>Icon</FieldLabel>
            <View className="flex-row flex-wrap gap-2">
              {HABIT_ICONS.map((value) => {
                const Icon = ICON_COMPONENTS[value];
                const active = icon === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setIcon(value)}
                    accessibilityRole="radio"
                    accessibilityLabel={`Choose ${value} icon`}
                    accessibilityState={{ selected: active }}
                    className="h-10 w-10 items-center justify-center rounded-lg border"
                    style={{
                      backgroundColor: active ? colors.accentSoft : colors.background,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <Icon color={active ? colors.primary : colors.muted} size={18} />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="mt-4">
            <FieldLabel>Category</FieldLabel>
            <View className="flex-row flex-wrap gap-2">
              {HABIT_CATEGORIES.map((value) => {
                const active = category === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setCategory(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className="rounded-full border px-3 py-2"
                    style={{
                      backgroundColor: active ? colors.accentSoft : 'transparent',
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

          <View className="mt-4">
            <FieldLabel>Accent color</FieldLabel>
            <View className="flex-row gap-3">
              {HABIT_COLORS.map((value) => {
                const active = color === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setColor(value)}
                    accessibilityRole="radio"
                    accessibilityLabel={`Choose color ${value}`}
                    accessibilityState={{ selected: active }}
                    className="h-10 w-10 items-center justify-center rounded-full"
                    style={{
                      borderWidth: active ? 2 : 0,
                      borderColor: colors.text,
                    }}
                  >
                    <View className="h-7 w-7 rounded-full" style={{ backgroundColor: value }} />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="mt-4">
            <FieldLabel>Frequency</FieldLabel>
            <View className="flex-row gap-2">
              {(
                [
                  ['daily', 'Every day'],
                  ['weekdays', 'Pick days'],
                  ['custom', 'Custom'],
                ] as const
              ).map(([value, label]) => {
                const active = frequencyType === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => {
                      setFrequencyType(value);
                      setFormError(null);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    className="h-10 flex-1 items-center justify-center rounded-lg border px-2"
                    style={{
                      backgroundColor: active ? colors.accentSoft : 'transparent',
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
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

          {frequencyType !== 'daily' ? (
            <View className="mt-3">
              <FieldLabel>Repeat on</FieldLabel>
              <View className="flex-row justify-between gap-1">
                {WEEKDAYS.map((day) => {
                  const active = weekdays.includes(day.value);
                  return (
                    <Pressable
                      key={day.name}
                      onPress={() => toggleWeekday(day.value)}
                      accessibilityRole="checkbox"
                      accessibilityLabel={day.name}
                      accessibilityState={{ checked: active }}
                      className="h-10 w-10 items-center justify-center rounded-full border"
                      style={{
                        backgroundColor: active ? colors.primary : colors.background,
                        borderColor: active ? colors.primary : colors.border,
                      }}
                    >
                      <AppText
                        style={{
                          color: active ? colors.onPrimary : colors.textSecondary,
                          fontSize: 12,
                          fontWeight: '700',
                        }}
                      >
                        {day.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
              {frequencyType === 'custom' ? (
                <View className="mt-3 flex-row items-center gap-3">
                  <AppText tone="muted" className="text-xs">Repeat every</AppText>
                  <TextInput
                    value={intervalWeeks}
                    onChangeText={setIntervalWeeks}
                    keyboardType="number-pad"
                    maxLength={2}
                    accessibilityLabel="Repeat interval in weeks"
                    style={inputStyle}
                    className="h-9 w-14 rounded-lg border px-2 text-center text-sm"
                  />
                  <AppText tone="muted" className="text-xs">weeks</AppText>
                </View>
              ) : null}
            </View>
          ) : null}

          <View className="mt-4 flex-row gap-3">
            <View className="flex-1">
              <FieldLabel>Daily target</FieldLabel>
              <TextInput
                value={target}
                onChangeText={setTarget}
                keyboardType="number-pad"
                maxLength={5}
                placeholder="Optional"
                placeholderTextColor={colors.muted}
                accessibilityLabel="Optional daily target"
                style={inputStyle}
                className="h-11 rounded-lg border px-3 text-sm"
              />
            </View>
            <View className="flex-1">
              <FieldLabel>Reminder time</FieldLabel>
              <TextInput
                value={reminderTime}
                onChangeText={setReminderTime}
                keyboardType="numbers-and-punctuation"
                maxLength={5}
                placeholder="HH:MM"
                placeholderTextColor={colors.muted}
                accessibilityLabel="Reminder time"
                style={inputStyle}
                className="h-11 rounded-lg border px-3 text-sm"
              />
            </View>
          </View>

          <View className="mt-4">
            <FieldLabel>Start date</FieldLabel>
            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Habit start date"
              style={inputStyle}
              className="h-11 rounded-lg border px-3 text-sm"
            />
          </View>

          {habit ? (
            <Pressable
              onPress={() => setIsActive((value) => !value)}
              accessibilityRole="switch"
              accessibilityState={{ checked: isActive }}
              accessibilityLabel="Habit active status"
              className="mt-4 flex-row items-center justify-between rounded-xl border px-4 py-3"
              style={{ backgroundColor: colors.background, borderColor: colors.border }}
            >
              <View>
                <AppText className="text-sm font-semibold">
                  {isActive ? 'Habit is active' : 'Habit is archived'}
                </AppText>
                <AppText tone="muted" className="mt-1 text-xs">
                  {isActive ? 'Included in today’s routine' : 'Hidden from today’s routine'}
                </AppText>
              </View>
              <View
                className="h-7 w-12 justify-center rounded-full px-1"
                style={{ backgroundColor: isActive ? colors.primary : colors.surfaceSecondary }}
              >
                <View
                  className="h-5 w-5 rounded-full"
                  style={{
                    alignSelf: isActive ? 'flex-end' : 'flex-start',
                    backgroundColor: colors.onPrimary,
                  }}
                />
              </View>
            </Pressable>
          ) : null}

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
            onPress={() => void handleSave()}
            disabled={isSaving || isUpdating}
            accessibilityRole="button"
            className="mt-5 h-12 flex-row items-center justify-center gap-2 rounded-lg"
            style={{
              backgroundColor: colors.primary,
              opacity: isSaving || isUpdating ? 0.7 : 1,
            }}
          >
            {isSaving || isUpdating ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : null}
            <AppText tone="inverse" className="font-semibold">
              {habit ? 'Save changes' : 'Create habit'}
            </AppText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
