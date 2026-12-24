import { create } from 'zustand';
import type {
  CalendarEvent,
  CalendarEventInput,
} from '@/features/calendar/types/event.types';
import {
  createUserEvent,
  deleteUserEvent,
  getEventErrorMessage,
  subscribeToUserEvents,
  updateUserEvent,
} from '@/features/calendar/services/eventService';

interface CalendarState {
  events: CalendarEvent[];
  isLoading: boolean;
  isSaving: boolean;
  pendingEventIds: string[];
  error: string | null;
  userId: string | null;
  listenerGeneration: number;
  unsubscribe: (() => void) | null;
  listenToEvents: (uid: string) => void;
  stopListening: (uid?: string) => void;
  addEvent: (input: CalendarEventInput) => Promise<boolean>;
  updateEvent: (id: string, input: CalendarEventInput) => Promise<boolean>;
  deleteEvent: (id: string) => Promise<boolean>;
  clearError: () => void;
}

export const useCalendarStore = create<CalendarState>((set, get) => {
  const runMutation = async (
    eventId: string,
    operation: (uid: string) => Promise<void>,
  ): Promise<boolean> => {
    const { userId, pendingEventIds, listenerGeneration } = get();
    if (!userId) {
      set({ error: 'Sign in before managing calendar events.' });
      return false;
    }
    if (pendingEventIds.includes(eventId)) return false;
    set({
      error: null,
      pendingEventIds: [...pendingEventIds, eventId],
    });

    try {
      await operation(userId);
      return true;
    } catch (error) {
      if (
        get().userId === userId &&
        get().listenerGeneration === listenerGeneration
      ) {
        set({ error: getEventErrorMessage(error) });
      }
      return false;
    } finally {
      const current = get();
      if (
        current.userId === userId &&
        current.listenerGeneration === listenerGeneration
      ) {
        set({
          pendingEventIds: current.pendingEventIds.filter(
            (id) => id !== eventId,
          ),
        });
      }
    }
  };

  return {
    events: [],
    isLoading: false,
    isSaving: false,
    pendingEventIds: [],
    error: null,
    userId: null,
    listenerGeneration: 0,
    unsubscribe: null,

    listenToEvents: (uid) => {
      const current = get();
      if (current.userId === uid && current.unsubscribe) return;
      current.unsubscribe?.();

      const generation = current.listenerGeneration + 1;
      set({
        events: [],
        isLoading: true,
        isSaving: false,
        pendingEventIds: [],
        error: null,
        userId: uid,
        listenerGeneration: generation,
        unsubscribe: null,
      });

      try {
        const unsubscribe = subscribeToUserEvents(
          uid,
          (events) => {
            if (
              get().userId !== uid ||
              get().listenerGeneration !== generation
            ) {
              return;
            }
            set({ events, isLoading: false, error: null });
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
              error: getEventErrorMessage(error),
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
          set({ isLoading: false, error: getEventErrorMessage(error) });
        }
      }
    },

    stopListening: (uid) => {
      const current = get();
      if (uid && current.userId !== uid) return;
      current.unsubscribe?.();
      set({
        events: [],
        isLoading: false,
        isSaving: false,
        pendingEventIds: [],
        error: null,
        userId: null,
        listenerGeneration: current.listenerGeneration + 1,
        unsubscribe: null,
      });
    },

    addEvent: async (input) => {
      const { userId, isSaving, listenerGeneration } = get();
      if (!userId) {
        set({ error: 'Sign in before creating a calendar event.' });
        return false;
      }
      if (isSaving) return false;
      set({ isSaving: true, error: null });

      try {
        await createUserEvent(userId, input);
        return true;
      } catch (error) {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ error: getEventErrorMessage(error) });
        }
        return false;
      } finally {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ isSaving: false });
        }
      }
    },

    updateEvent: (id, input) =>
      runMutation(id, (uid) => updateUserEvent(uid, id, input)),
    deleteEvent: (id) => runMutation(id, (uid) => deleteUserEvent(uid, id)),
    clearError: () => set({ error: null }),
  };
});
