import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Clock3, Trash2, X } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import {
  EVENT_COLORS,
} from '@/features/calendar/services/eventService';
import type {
  CalendarEvent,
  CalendarEventInput,
} from '@/features/calendar/types/event.types';
import { useCalendarStore } from '@/stores/calendarStore';
import { confirmAction } from '@/stores/feedbackStore';
import { useThemeColors } from '@/theme/useThemeColors';

interface EventEditorModalProps {
  visible: boolean;
  selectedDate: string;
  event?: CalendarEvent;
  onClose: () => void;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function validateTime(value: string): boolean {
  return !value || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <AppText className="mb-2 text-xs font-semibold" tone="muted">
      {children}
    </AppText>
  );
}

export function EventEditorModal({
  visible,
  selectedDate,
  event,
  onClose,
}: EventEditorModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <EventEditorForm
        key={`${event?.id ?? 'new'}-${visible ? 'open' : 'closed'}-${selectedDate}`}
        visible={visible}
        selectedDate={selectedDate}
        event={event}
        onClose={onClose}
        bottomInset={insets.bottom}
      />
    </Modal>
  );
}

function EventEditorForm({
  visible,
  selectedDate,
  event,
  onClose,
  bottomInset,
}: EventEditorModalProps & { bottomInset: number }) {
  const { colors } = useThemeColors();
  const addEvent = useCalendarStore((state) => state.addEvent);
  const updateEvent = useCalendarStore((state) => state.updateEvent);
  const deleteEvent = useCalendarStore((state) => state.deleteEvent);
  const isSaving = useCalendarStore((state) => state.isSaving);
  const pendingEventIds = useCalendarStore((state) => state.pendingEventIds);
  const storeError = useCalendarStore((state) => state.error);
  const clearError = useCalendarStore((state) => state.clearError);
  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [startDate, setStartDate] = useState(event?.startDate ?? selectedDate);
  const [endDate, setEndDate] = useState(event?.endDate ?? selectedDate);
  const [startTime, setStartTime] = useState(event?.startTime ?? '');
  const [endTime, setEndTime] = useState(event?.endTime ?? '');
  const [color, setColor] = useState(event?.color ?? EVENT_COLORS[0]);
  const [formError, setFormError] = useState<string | null>(null);
  const submitting = useRef(false);
  const mutationPending = event ? pendingEventIds.includes(event.id) : false;

  useEffect(() => {
    if (visible) clearError();
  }, [clearError, visible]);

  const validate = (): string | null => {
    if (!title.trim()) return 'An event title is required.';
    if (title.trim().length > 160) return 'Keep the title under 160 characters.';
    if (description.trim().length > 3000) {
      return 'Keep the description under 3,000 characters.';
    }
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return 'Enter real dates using YYYY-MM-DD.';
    }
    if (!validateTime(startTime) || !validateTime(endTime)) {
      return 'Enter times using 24-hour HH:MM format.';
    }
    if (endDate < startDate) return 'The end date cannot be before the start date.';
    if (
      startDate === endDate &&
      (startTime || endTime) &&
      (endTime || '23:59') < (startTime || '00:00')
    ) {
      return 'The end time cannot be before the start time.';
    }
    return null;
  };

  const handleSave = async () => {
    if (submitting.current || isSaving || mutationPending) return;
    clearError();
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    submitting.current = true;
    setFormError(null);
    const input: CalendarEventInput = {
      title: title.trim(),
      description: description.trim(),
      startDate,
      endDate,
      startTime: startTime || null,
      endTime: endTime || null,
      color,
    };

    try {
      const saved = event
        ? await updateEvent(event.id, input)
        : await addEvent(input);
      if (saved) onClose();
    } finally {
      submitting.current = false;
    }
  };

  const handleDelete = () => {
    if (!event) return;
    confirmAction({
      title: 'Delete event?',
      message: `“${event.title}” will be permanently deleted. This can't be undone.`,
      confirmLabel: 'Delete event',
      destructive: true,
      preferNative: true,
      successMessage: 'Event deleted',
      onConfirm: async () => {
        const deleted = await deleteEvent(event.id);
        if (deleted) onClose();
        return deleted;
      },
    });
  };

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
        accessibilityLabel="Dismiss event editor"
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
                {event ? 'Edit event' : 'New event'}
              </AppText>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close event editor"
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
            autoFocus={visible && !event}
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              setFormError(null);
              clearError();
            }}
            placeholder="What’s happening?"
            placeholderTextColor={colors.muted}
            returnKeyType="next"
            maxLength={160}
            accessibilityLabel="Event title"
            style={inputStyle}
            className="h-12 rounded-lg border px-4 text-sm"
          />

          <View className="mt-4">
            <FieldLabel>Description</FieldLabel>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Add a few details..."
              placeholderTextColor={colors.muted}
              multiline
              maxLength={3000}
              textAlignVertical="top"
              accessibilityLabel="Event description"
              style={[inputStyle, { minHeight: 76 }]}
              className="rounded-xl border px-4 py-3 text-sm leading-5"
            />
          </View>

          <View className="mt-4 flex-row gap-3">
            <View className="min-w-0 flex-1">
              <FieldLabel>Starts *</FieldLabel>
              <View className="h-12 flex-row items-center gap-2 rounded-lg border px-3" style={inputStyle}>
                <CalendarDays color={colors.muted} size={15} />
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  accessibilityLabel="Event start date"
                  style={{ color: colors.text, flex: 1, fontSize: 12 }}
                />
              </View>
            </View>
            <View className="min-w-0 flex-1">
              <FieldLabel>Ends *</FieldLabel>
              <View className="h-12 flex-row items-center gap-2 rounded-lg border px-3" style={inputStyle}>
                <CalendarDays color={colors.muted} size={15} />
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  accessibilityLabel="Event end date"
                  style={{ color: colors.text, flex: 1, fontSize: 12 }}
                />
              </View>
            </View>
          </View>

          <View className="mt-4 flex-row gap-3">
            <View className="min-w-0 flex-1">
              <FieldLabel>Start time</FieldLabel>
              <View className="h-12 flex-row items-center gap-2 rounded-lg border px-3" style={inputStyle}>
                <Clock3 color={colors.muted} size={15} />
                <TextInput
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="HH:MM"
                  placeholderTextColor={colors.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  accessibilityLabel="Event start time"
                  style={{ color: colors.text, flex: 1, fontSize: 12 }}
                />
              </View>
            </View>
            <View className="min-w-0 flex-1">
              <FieldLabel>End time</FieldLabel>
              <View className="h-12 flex-row items-center gap-2 rounded-lg border px-3" style={inputStyle}>
                <Clock3 color={colors.muted} size={15} />
                <TextInput
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="HH:MM"
                  placeholderTextColor={colors.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  accessibilityLabel="Event end time"
                  style={{ color: colors.text, flex: 1, fontSize: 12 }}
                />
              </View>
            </View>
          </View>

          <View className="mt-4">
            <FieldLabel>Event color</FieldLabel>
            <View className="flex-row gap-3">
              {EVENT_COLORS.map((value) => {
                const active = color === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setColor(value)}
                    accessibilityRole="radio"
                    accessibilityLabel={`Choose event color ${value}`}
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

          {formError || storeError ? (
            <AppText tone="danger" accessibilityRole="alert" className="mt-3 text-xs leading-5">
              {formError ?? storeError}
            </AppText>
          ) : null}

          <Pressable
            onPress={() => void handleSave()}
            disabled={isSaving || mutationPending}
            accessibilityRole="button"
            className="mt-5 h-12 flex-row items-center justify-center gap-2 rounded-lg"
            style={{
              backgroundColor: colors.primary,
              opacity: isSaving || mutationPending ? 0.7 : 1,
            }}
          >
            {isSaving || mutationPending ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : null}
            <AppText tone="inverse" className="font-semibold">
              {event ? 'Save changes' : 'Add event'}
            </AppText>
          </Pressable>
          {event ? (
            <Pressable
              onPress={handleDelete}
              disabled={mutationPending}
              accessibilityRole="button"
              className="mt-2 h-11 flex-row items-center justify-center gap-2"
            >
              <Trash2 color={colors.danger} size={15} />
              <AppText tone="danger" className="text-sm font-semibold">Delete event</AppText>
            </Pressable>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
