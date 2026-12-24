import { create } from 'zustand';
import type { Note, NoteInput } from '@/features/notes/types/note.types';
import {
  createUserNote,
  deleteUserNote,
  getNoteErrorMessage,
  setUserNotePinned,
  subscribeToUserNotes,
  updateUserNote,
} from '@/features/notes/services/noteService';

interface NotesState {
  notes: Note[];
  isLoading: boolean;
  isCreating: boolean;
  pendingNoteIds: string[];
  error: string | null;
  userId: string | null;
  listenerGeneration: number;
  unsubscribe: (() => void) | null;
  listenToNotes: (uid: string) => void;
  stopListening: (uid?: string) => void;
  addNote: (input: NoteInput) => Promise<string | null>;
  updateNote: (id: string, input: NoteInput) => Promise<boolean>;
  setPinned: (id: string, isPinned: boolean) => Promise<boolean>;
  deleteNote: (id: string) => Promise<boolean>;
  clearError: () => void;
}

export const useNotesStore = create<NotesState>((set, get) => {
  const runMutation = async (
    noteId: string,
    operation: (uid: string) => Promise<void>,
  ): Promise<boolean> => {
    const { userId, pendingNoteIds, listenerGeneration } = get();
    if (!userId) {
      set({ error: 'Sign in before managing notes.' });
      return false;
    }
    if (pendingNoteIds.includes(noteId)) return false;
    set({
      error: null,
      pendingNoteIds: [...pendingNoteIds, noteId],
    });

    try {
      await operation(userId);
      return true;
    } catch (error) {
      if (
        get().userId === userId &&
        get().listenerGeneration === listenerGeneration
      ) {
        set({ error: getNoteErrorMessage(error) });
      }
      return false;
    } finally {
      const current = get();
      if (
        current.userId === userId &&
        current.listenerGeneration === listenerGeneration
      ) {
        set({
          pendingNoteIds: current.pendingNoteIds.filter((id) => id !== noteId),
        });
      }
    }
  };

  return {
    notes: [],
    isLoading: false,
    isCreating: false,
    pendingNoteIds: [],
    error: null,
    userId: null,
    listenerGeneration: 0,
    unsubscribe: null,

    listenToNotes: (uid) => {
      const current = get();
      if (current.userId === uid && current.unsubscribe) return;
      current.unsubscribe?.();

      const generation = current.listenerGeneration + 1;
      set({
        notes: [],
        isLoading: true,
        isCreating: false,
        pendingNoteIds: [],
        error: null,
        userId: uid,
        listenerGeneration: generation,
        unsubscribe: null,
      });

      try {
        const unsubscribe = subscribeToUserNotes(
          uid,
          (notes) => {
            if (
              get().userId !== uid ||
              get().listenerGeneration !== generation
            ) {
              return;
            }
            set({ notes, isLoading: false, error: null });
          },
          (error) => {
            const latest = get();
            if (
              latest.userId !== uid ||
              latest.listenerGeneration !== generation
            ) {
              return;
            }
            latest.unsubscribe?.();
            set({
              isLoading: false,
              error: getNoteErrorMessage(error),
              unsubscribe: null,
            });
          },
        );
        if (
          get().userId === uid &&
          get().listenerGeneration === generation
        ) {
          set({ unsubscribe });
        } else {
          unsubscribe();
        }
      } catch (error) {
        if (
          get().userId === uid &&
          get().listenerGeneration === generation
        ) {
          set({
            isLoading: false,
            error: getNoteErrorMessage(error),
          });
        }
      }
    },

    stopListening: (uid) => {
      const current = get();
      if (uid && current.userId !== uid) return;
      current.unsubscribe?.();
      set({
        notes: [],
        isLoading: false,
        isCreating: false,
        pendingNoteIds: [],
        error: null,
        userId: null,
        listenerGeneration: current.listenerGeneration + 1,
        unsubscribe: null,
      });
    },

    addNote: async (input) => {
      const { userId, isCreating, listenerGeneration } = get();
      if (!userId) {
        set({ error: 'Sign in before creating a note.' });
        return null;
      }
      if (isCreating) return null;
      set({ isCreating: true, error: null });

      try {
        return await createUserNote(userId, input);
      } catch (error) {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ error: getNoteErrorMessage(error) });
        }
        return null;
      } finally {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ isCreating: false });
        }
      }
    },

    updateNote: (id, input) =>
      runMutation(id, (uid) => updateUserNote(uid, id, input)),
    setPinned: (id, isPinned) =>
      runMutation(id, (uid) => setUserNotePinned(uid, id, isPinned)),
    deleteNote: (id) => runMutation(id, (uid) => deleteUserNote(uid, id)),
    clearError: () => set({ error: null }),
  };
});
