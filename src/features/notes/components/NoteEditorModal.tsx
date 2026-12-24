import { useCallback, useEffect, useRef, useState } from 'react';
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
import { Check, Clock3, X } from 'lucide-react-native';
import type { Note, NoteInput } from '@/features/notes/types/note.types';
import { useNotesStore } from '@/stores/notesStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { AppText } from '@/components/ui/AppText';

interface NoteEditorModalProps {
  visible: boolean;
  note?: Note;
  onClose: () => void;
}

const categories = ['General', 'Personal', 'Work', 'Ideas', 'Journal'];

export function NoteEditorModal({
  visible,
  note,
  onClose,
}: NoteEditorModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {note ? (
        <NoteEditorForm
          key={`${note.id}-${visible ? 'open' : 'closed'}`}
          visible={visible}
          note={note}
          onClose={onClose}
          bottomInset={insets.bottom}
        />
      ) : null}
    </Modal>
  );
}

function NoteEditorForm({
  visible,
  note,
  onClose,
  bottomInset,
}: NoteEditorModalProps & { note: Note; bottomInset: number }) {
  const { colors } = useThemeColors();
  const updateNote = useNotesStore((state) => state.updateNote);
  const pendingNoteIds = useNotesStore((state) => state.pendingNoteIds);
  const storeError = useNotesStore((state) => state.error);
  const clearError = useNotesStore((state) => state.clearError);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [category, setCategory] = useState(note.category || 'General');
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'unsaved'>(
    'saved',
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const savedFieldsRef = useRef<NoteInput>({
    title: note.title,
    content: note.content,
    category: note.category || 'General',
  });
  const latestFieldsRef = useRef<NoteInput>({
    title: note.title,
    content: note.content,
    category: note.category || 'General',
  });

  const hasChanges = useCallback(() => {
    const saved = savedFieldsRef.current;
    const latest = latestFieldsRef.current;
    return (
      saved.title !== latest.title ||
      saved.content !== latest.content ||
      saved.category !== latest.category
    );
  }, []);

  const saveDraft = useCallback(async (): Promise<boolean> => {
    if (!hasChanges()) return true;
    if (savingRef.current) return false;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    savingRef.current = true;
    setSaveState('saving');
    clearError();
    const fields = { ...latestFieldsRef.current };

    try {
      const saved = await updateNote(note.id, fields);
      if (saved) {
        savedFieldsRef.current = fields;
        setSaveState(
          fields.title === latestFieldsRef.current.title &&
            fields.content === latestFieldsRef.current.content &&
            fields.category === latestFieldsRef.current.category
            ? 'saved'
            : 'unsaved',
        );
      } else {
        setSaveState('unsaved');
      }
      return saved;
    } finally {
      savingRef.current = false;
    }
  }, [clearError, hasChanges, note.id, updateNote]);

  useEffect(() => {
    latestFieldsRef.current = { title, content, category };
  }, [category, content, title]);

  useEffect(() => {
    if (!visible || !hasChanges()) return undefined;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void saveDraft();
    }, 700);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [category, content, hasChanges, saveDraft, title, visible]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const closeAfterSaving = async () => {
    const saved = await saveDraft();
    if (saved) onClose();
  };
  const isSaving = pendingNoteIds.includes(note.id);
  const inputStyle = {
    color: colors.text,
    backgroundColor: colors.background,
    borderColor: colors.border,
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      style={{
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: colors.overlay,
      }}
    >
      <Pressable
        onPress={() => void closeAfterSaving()}
        accessibilityLabel="Dismiss note editor"
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
      />
      <SafeAreaView
        edges={['bottom']}
        className="overflow-hidden rounded-t-xl"
        style={{
          maxHeight: '96%',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          paddingBottom: Math.max(bottomInset, 12),
        }}
      >
        <View className="flex-row items-center justify-between px-5 pb-3 pt-5">
          <View>
            <AppText className="mt-1 text-xl font-semibold">
              {note ? 'Edit note' : 'New note'}
            </AppText>
          </View>
          <View className="flex-row items-center gap-3">
            <View className="flex-row items-center gap-1">
              {saveState === 'saving' || isSaving ? (
                <ActivityIndicator color={colors.primary} size="small" />
              ) : saveState === 'saved' ? (
                <Check color={colors.success} size={14} />
              ) : (
                <Clock3 color={colors.warning} size={14} />
              )}
              <AppText tone="muted" className="text-xs">
                {saveState === 'saved' ? 'Saved' : 'Saving'}
              </AppText>
            </View>
            <Pressable
              onPress={() => void closeAfterSaving()}
              accessibilityRole="button"
              accessibilityLabel="Save and close note"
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
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        >
          <TextInput
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              setSaveState('unsaved');
            }}
            placeholder="Untitled note"
            placeholderTextColor={colors.muted}
            maxLength={160}
            accessibilityLabel="Note title"
            style={{ color: colors.text }}
            className="mb-3 text-2xl font-bold tracking-tight"
          />

          <View className="mb-4 flex-row flex-wrap gap-2">
            {categories.map((value) => {
              const selected = category === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => {
                    setCategory(value);
                    setSaveState('unsaved');
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  className="rounded-full border px-3 py-2"
                  style={{
                    backgroundColor: selected
                      ? colors.accentSoft
                      : 'transparent',
                    borderColor: selected ? colors.primary : colors.border,
                  }}
                >
                  <AppText
                    tone={selected ? 'primary' : 'muted'}
                    className="text-xs font-medium"
                  >
                    {value}
                  </AppText>
                </Pressable>
              );
            })}
            {!categories.includes(category) ? (
              <Pressable
                onPress={() => {
                  setCategory('General');
                  setSaveState('unsaved');
                }}
                className="rounded-full border px-3 py-2"
                style={{
                  backgroundColor: colors.accentSoft,
                  borderColor: colors.primary,
                }}
              >
                <AppText tone="primary" className="text-xs font-medium">
                  {category}
                </AppText>
              </Pressable>
            ) : null}
          </View>

          <TextInput
            value={content}
            onChangeText={(value) => {
              setContent(value);
              setSaveState('unsaved');
            }}
            placeholder="Start writing..."
            placeholderTextColor={colors.muted}
            multiline
            maxLength={20000}
            textAlignVertical="top"
            accessibilityLabel="Note content"
            style={[inputStyle, { minHeight: 160 }]}
            className="rounded-xl border px-4 py-4 text-sm leading-6"
          />
          {storeError ? (
            <AppText
              tone="danger"
              accessibilityRole="alert"
              className="mt-3 text-xs leading-5"
            >
              {storeError}
            </AppText>
          ) : null}
          <AppText tone="muted" className="mt-2 text-right text-xs">
            Changes save automatically
          </AppText>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
