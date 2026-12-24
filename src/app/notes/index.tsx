import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  FadeInDown,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';
import {
  ArrowLeft,
  Clock3,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { EmptyState } from '@/components/common/EmptyState';
import { SpringPressable } from '@/components/common/SpringPressable';
import { RowSkeleton } from '@/components/common/RowSkeleton';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { NoteEditorModal } from '@/features/notes/components/NoteEditorModal';
import type { Note, NoteFilter } from '@/features/notes/types/note.types';
import { useAuthStore } from '@/stores/authStore';
import { useNotesStore } from '@/stores/notesStore';
import { confirmAction } from '@/stores/feedbackStore';
import { useThemeColors } from '@/theme/useThemeColors';

const FILTERS: { value: NoteFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pinned', label: 'Pinned' },
  { value: 'recent', label: 'Recent' },
];

const ACCENT_STRIPES = ['#F5C518', '#A98BF5', '#FF9142', '#34D399'];

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently updated';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export default function NotesScreen() {
  const user = useAuthStore((state) => state.user);
  const allNotes = useNotesStore((state) => state.notes);
  const isLoading = useNotesStore((state) => state.isLoading);
  const isCreating = useNotesStore((state) => state.isCreating);
  const error = useNotesStore((state) => state.error);
  const addNote = useNotesStore((state) => state.addNote);
  const deleteNote = useNotesStore((state) => state.deleteNote);
  const setPinned = useNotesStore((state) => state.setPinned);
  const clearError = useNotesStore((state) => state.clearError);
  const listenToNotes = useNotesStore((state) => state.listenToNotes);
  const { colors } = useThemeColors();

  const [query, setQuery] = useState('');
  const [recentAnchor] = useState(() => Date.now());
  const [filter, setFilter] = useState<NoteFilter>('all');
  const [category, setCategory] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState<Note | undefined>();
  const [editorVisible, setEditorVisible] = useState(false);

  const notes = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return allNotes
      .filter((note) => note.userId === user?.uid)
      .filter((note) => filter !== 'pinned' || note.isPinned)
      .filter(
        (note) =>
          filter !== 'recent' ||
          recentAnchor - new Date(note.updatedAt).getTime() <=
            7 * 24 * 60 * 60 * 1000,
      )
      .filter((note) => !category || note.category === category)
      .filter(
        (note) =>
          !normalizedQuery ||
          note.title.toLocaleLowerCase().includes(normalizedQuery) ||
          note.content.toLocaleLowerCase().includes(normalizedQuery) ||
          note.category.toLocaleLowerCase().includes(normalizedQuery),
      )
      .sort(
        (left, right) =>
          Number(right.isPinned) - Number(left.isPinned) ||
          right.updatedAt.localeCompare(left.updatedAt),
      );
  }, [allNotes, category, filter, query, recentAnchor, user?.uid]);

  const categories = useMemo(
    () => [...new Set(allNotes.map((note) => note.category))].sort(),
    [allNotes],
  );

  const createNote = async () => {
    if (!user?.uid || isCreating) return;
    clearError();
    const now = new Date().toISOString();
    const input = { title: 'Untitled note', content: '', category: 'General' };
    const id = await addNote(input);
    if (!id) return;

    setEditingNote({
      id,
      userId: user.uid,
      ...input,
      isPinned: false,
      createdAt: now,
      updatedAt: now,
    });
    setEditorVisible(true);
  };

  const confirmDelete = (note: Note) => {
    confirmAction({
      title: 'Delete note?',
      message: `“${note.title}” will be permanently deleted. This can't be undone.`,
      confirmLabel: 'Delete note',
      destructive: true,
      successMessage: 'Note deleted',
      onConfirm: () => deleteNote(note.id),
    });
  };

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <SpringPressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/(tabs)')
          }
          accessibilityLabel="Go back"
          scaleTo={0.92}
        >
          <View
            style={[
              styles.backBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <ArrowLeft color={colors.text} size={18} />
          </View>
        </SpringPressable>

        <AppText style={styles.headerTitle}>Notes</AppText>

        <SpringPressable
          onPress={() => void createNote()}
          disabled={isCreating}
          accessibilityLabel="Create a note"
          scaleTo={0.94}
        >
          <View
            style={[
              styles.newNoteBtn,
              {
                backgroundColor: colors.primary,
                opacity: isCreating ? 0.7 : 1,
              },
            ]}
          >
            {isCreating ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : (
              <Plus color={colors.onPrimary} size={16} strokeWidth={2.5} />
            )}
            <AppText style={[styles.newNoteText, { color: colors.onPrimary }]}>New</AppText>
          </View>
        </SpringPressable>
      </View>

      <View
        style={[
          styles.searchBar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Search color={colors.muted} size={17} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes..."
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search notes"
          returnKeyType="search"
          style={[styles.searchInput, { color: colors.text }]}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <X color={colors.muted} size={16} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filtersRow}>
        {FILTERS.map((item) => {
          const selected = filter === item.value;
          return (
            <SpringPressable
              key={item.value}
              onPress={() => setFilter(item.value)}
              scaleTo={0.94}
            >
              <View
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: selected
                      ? colors.primary
                      : colors.surface,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <AppText
                  style={{
                    color: selected ? colors.onPrimary : colors.muted,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {item.label}
                </AppText>
              </View>
            </SpringPressable>
          );
        })}
      </View>

      {categories.length ? (
        <View style={styles.catWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.catScrollView}
            contentContainerStyle={styles.catScroll}
          >
            {categories.map((item) => {
              const selected = category === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCategory(selected ? null : item)}
                  style={[
                    styles.catPill,
                    {
                      backgroundColor: selected
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <AppText
                    style={{
                      color: selected ? colors.primary : colors.muted,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {item}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {error ? (
        <View
          style={[
            styles.errorBanner,
            {
              backgroundColor: colors.surface,
              borderColor: colors.danger,
            },
          ]}
        >
          <AppText tone="danger" style={styles.errorBannerText}>
            {error}
          </AppText>
          {user?.uid ? (
            <Pressable onPress={() => listenToNotes(user.uid)}>
              <AppText style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
                Retry
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.countHeader}>
        <AppText style={styles.sectionTitle}>Collected</AppText>
        <AppText tone="muted" style={styles.countText}>
          {notes.length} {notes.length === 1 ? 'note' : 'notes'}
        </AppText>
      </View>

      {isLoading ? (
        <RowSkeleton rows={5} label="Loading your notes" />
      ) : notes.length ? (
        <View style={styles.notesList}>
          {notes.map((item, index) => {
            const stripeColor = ACCENT_STRIPES[index % ACCENT_STRIPES.length];
            return (
              <Animated.View
                key={item.id}
                layout={LinearTransition.springify().reduceMotion(
                  ReduceMotion.System,
                )}
              >
                <Pressable
                  onPress={() => {
                    setEditingNote(item);
                    setEditorVisible(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit note ${item.title}`}
                  style={[
                    styles.noteCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[styles.stripe, { backgroundColor: stripeColor }]}
                  />
                  <View style={styles.noteBody}>
                    <View style={styles.noteTop}>
                      <View style={styles.noteTitleCol}>
                        <View style={styles.titleRow}>
                          {item.isPinned ? (
                            <Pin
                              color={colors.primary}
                              size={13}
                              fill={colors.primary}
                            />
                          ) : null}
                          <AppText style={styles.noteTitle} numberOfLines={1}>
                            {item.title}
                          </AppText>
                        </View>
                        <View style={styles.metaRow}>
                          <AppText
                            style={{
                              color: stripeColor,
                              fontSize: 11,
                              fontWeight: '700',
                            }}
                          >
                            {item.category}
                          </AppText>
                          <AppText tone="muted" style={styles.dotSep}>
                            •
                          </AppText>
                          <Clock3 color={colors.muted} size={11} />
                          <AppText tone="muted" style={styles.dateText}>
                            {formatUpdatedAt(item.updatedAt)}
                          </AppText>
                        </View>
                      </View>

                      <View style={styles.actionsRow}>
                        <Pressable
                          onPress={(event) => {
                            event.stopPropagation();
                            void setPinned(item.id, !item.isPinned);
                          }}
                          hitSlop={8}
                          style={styles.actionIconBtn}
                          accessibilityLabel={
                            item.isPinned ? 'Unpin note' : 'Pin note'
                          }
                        >
                          <Pin
                            color={
                              item.isPinned ? colors.primary : colors.muted
                            }
                            size={15}
                            fill={item.isPinned ? colors.primary : 'transparent'}
                          />
                        </Pressable>
                        <Pressable
                          onPress={(event) => {
                            event.stopPropagation();
                            confirmDelete(item);
                          }}
                          hitSlop={8}
                          style={styles.actionIconBtn}
                          accessibilityLabel={`Delete ${item.title}`}
                        >
                          <Trash2 color={colors.muted} size={15} />
                        </Pressable>
                      </View>
                    </View>

                    {item.content ? (
                      <AppText
                        tone="secondary"
                        style={styles.notePreview}
                        numberOfLines={3}
                      >
                        {item.content}
                      </AppText>
                    ) : (
                      <AppText tone="muted" style={styles.emptyContent}>
                        Tap to add your first thought…
                      </AppText>
                    )}
                  </View>
                </Pressable>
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
              borderColor: colors.border,
            },
          ]}
        >
          <EmptyState
            icon={filter === 'pinned' ? Pin : NotebookPen}
            title={
              query || category || filter !== 'all'
                ? 'No matching notes'
                : 'Your notes live here'
            }
            description={
              query || category || filter !== 'all'
                ? 'Try another search or filter.'
                : 'Save an idea, reflection, or reminder to get started.'
            }
            actionLabel={
              !query && !category && filter === 'all'
                ? 'Create a note'
                : undefined
            }
            onActionPress={() => void createNote()}
          />
        </View>
      )}

      <NoteEditorModal
        visible={editorVisible}
        note={editingNote}
        onClose={() => {
          setEditorVisible(false);
          setEditingNote(undefined);
        }}
      />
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
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  newNoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 38,
  },
  newNoteText: {
    fontSize: 13,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    height: '100%',
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterPill: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  catWrap: {
    flexShrink: 0,
  },
  catScrollView: {
    flexGrow: 0,
  },
  catScroll: {
    gap: 8,
    paddingRight: 8,
    alignItems: 'center',
  },
  catPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    paddingRight: 10,
  },
  countHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
  },
  notesList: {
    gap: 12,
  },
  noteCard: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stripe: {
    width: 4,
  },
  noteBody: {
    flex: 1,
    padding: 14,
  },
  noteTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  noteTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noteTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dotSep: {
    fontSize: 11,
  },
  dateText: {
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIconBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notePreview: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyContent: {
    marginTop: 8,
    fontSize: 12,
    fontStyle: 'italic',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
});
