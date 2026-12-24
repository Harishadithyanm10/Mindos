import { create } from 'zustand';
import type {
  Habit,
  HabitCompletion,
  HabitInput,
} from '@/features/habits/types/habit.types';
import {
  createUserHabit,
  deleteUserHabit,
  getHabitErrorMessage,
  setHabitCompletion,
  subscribeToHabitCompletions,
  subscribeToUserHabits,
  updateUserHabit,
} from '@/features/habits/services/habitService';
import { getLocalDateKey } from '@/utils/dates';

interface HabitState {
  habits: Habit[];
  completions: Record<string, HabitCompletion[]>;
  isLoading: boolean;
  isSaving: boolean;
  pendingHabitIds: string[];
  error: string | null;
  userId: string | null;
  listenerGeneration: number;
  unsubscribe: (() => void) | null;
  completionUnsubscribes: Record<string, () => void>;
  listenToHabits: (uid: string) => void;
  stopListening: (uid?: string) => void;
  addHabit: (input: HabitInput) => Promise<boolean>;
  updateHabit: (id: string, input: HabitInput) => Promise<boolean>;
  setHabitActive: (id: string, active: boolean) => Promise<boolean>;
  toggleHabit: (habitId: string, date?: string) => Promise<boolean>;
  deleteHabit: (habitId: string) => Promise<boolean>;
  clearError: () => void;
}

export const useHabitStore = create<HabitState>((set, get) => {
  const runMutation = async (
    habitId: string,
    operation: (uid: string) => Promise<void>,
  ): Promise<boolean> => {
    const { userId, pendingHabitIds, listenerGeneration } = get();
    if (!userId) {
      set({ error: 'Sign in before managing habits.' });
      return false;
    }
    if (pendingHabitIds.includes(habitId)) return false;
    set({
      error: null,
      pendingHabitIds: [...pendingHabitIds, habitId],
    });

    try {
      await operation(userId);
      return true;
    } catch (error) {
      if (
        get().userId === userId &&
        get().listenerGeneration === listenerGeneration
      ) {
        set({ error: getHabitErrorMessage(error) });
      }
      return false;
    } finally {
      const current = get();
      if (
        current.userId === userId &&
        current.listenerGeneration === listenerGeneration
      ) {
        set({
          pendingHabitIds: current.pendingHabitIds.filter(
            (id) => id !== habitId,
          ),
        });
      }
    }
  };

  const stopCompletionListeners = (
    listeners: Record<string, () => void>,
  ) => {
    Object.values(listeners).forEach((unsubscribe) => unsubscribe());
  };

  return {
    habits: [],
    completions: {},
    isLoading: false,
    isSaving: false,
    pendingHabitIds: [],
    error: null,
    userId: null,
    listenerGeneration: 0,
    unsubscribe: null,
    completionUnsubscribes: {},

    listenToHabits: (uid) => {
      const current = get();
      if (current.userId === uid && current.unsubscribe) return;
      current.unsubscribe?.();
      stopCompletionListeners(current.completionUnsubscribes);

      const generation = current.listenerGeneration + 1;
      set({
        habits: [],
        completions: {},
        isLoading: true,
        isSaving: false,
        pendingHabitIds: [],
        error: null,
        userId: uid,
        listenerGeneration: generation,
        unsubscribe: null,
        completionUnsubscribes: {},
      });

      try {
        const unsubscribe = subscribeToUserHabits(
          uid,
          (habits) => {
            const latest = get();
            if (
              latest.userId !== uid ||
              latest.listenerGeneration !== generation
            ) {
              return;
            }

            const habitIds = new Set(habits.map((habit) => habit.id));
            const listeners = { ...latest.completionUnsubscribes };
            const completionMap = { ...latest.completions };

            for (const [habitId, stop] of Object.entries(listeners)) {
              if (!habitIds.has(habitId)) {
                stop();
                delete listeners[habitId];
                delete completionMap[habitId];
              }
            }

            const mergedHabits = habits.map((habit) => ({
              ...habit,
              completedDates: (completionMap[habit.id] ?? []).map(
                (completion) => completion.date,
              ),
            }));
            set({
              habits: mergedHabits,
              completions: completionMap,
              isLoading: false,
              error: null,
              completionUnsubscribes: listeners,
            });

            for (const habit of habits) {
              if (listeners[habit.id]) continue;
              const completionUnsubscribe = subscribeToHabitCompletions(
                uid,
                habit.id,
                (completions) => {
                  const state = get();
                  if (
                    state.userId !== uid ||
                    state.listenerGeneration !== generation
                  ) {
                    return;
                  }
                  set((currentState) => ({
                    completions: {
                      ...currentState.completions,
                      [habit.id]: completions,
                    },
                    habits: currentState.habits.map((currentHabit) =>
                      currentHabit.id === habit.id
                        ? {
                            ...currentHabit,
                            completedDates: completions.map(
                              (completion) => completion.date,
                            ),
                          }
                        : currentHabit,
                    ),
                    error: null,
                  }));
                },
                (error) => {
                  const state = get();
                  if (
                    state.userId === uid &&
                    state.listenerGeneration === generation
                  ) {
                    set({ error: getHabitErrorMessage(error) });
                  }
                },
              );
              const state = get();
              if (
                state.userId === uid &&
                state.listenerGeneration === generation
              ) {
                set((currentState) => ({
                  completionUnsubscribes: {
                    ...currentState.completionUnsubscribes,
                    [habit.id]: completionUnsubscribe,
                  },
                }));
              } else {
                completionUnsubscribe();
              }
            }
          },
          (error) => {
            const state = get();
            if (
              state.userId !== uid ||
              state.listenerGeneration !== generation
            ) {
              return;
            }
            state.unsubscribe?.();
            stopCompletionListeners(state.completionUnsubscribes);
            set({
              isLoading: false,
              error: getHabitErrorMessage(error),
              unsubscribe: null,
              completionUnsubscribes: {},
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
          set({ isLoading: false, error: getHabitErrorMessage(error) });
        }
      }
    },

    stopListening: (uid) => {
      const current = get();
      if (uid && current.userId !== uid) return;
      current.unsubscribe?.();
      stopCompletionListeners(current.completionUnsubscribes);
      set({
        habits: [],
        completions: {},
        isLoading: false,
        isSaving: false,
        pendingHabitIds: [],
        error: null,
        userId: null,
        listenerGeneration: current.listenerGeneration + 1,
        unsubscribe: null,
        completionUnsubscribes: {},
      });
    },

    addHabit: async (input) => {
      const { userId, isSaving, listenerGeneration } = get();
      if (!userId) {
        set({ error: 'Sign in before creating a habit.' });
        return false;
      }
      if (isSaving) return false;
      set({ isSaving: true, error: null });
      try {
        await createUserHabit(userId, input);
        return true;
      } catch (error) {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ error: getHabitErrorMessage(error) });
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

    updateHabit: (id, input) =>
      runMutation(id, (uid) => updateUserHabit(uid, id, input)),

    setHabitActive: (id, active) => {
      const habit = get().habits.find((item) => item.id === id);
      if (!habit) {
        set({ error: 'This habit is no longer available.' });
        return Promise.resolve(false);
      }
      return runMutation(id, (uid) =>
        updateUserHabit(uid, id, {
          name: habit.name,
          description: habit.description,
          icon: habit.icon,
          category: habit.category,
          color: habit.color,
          frequency: habit.frequency,
          ...(habit.target ? { target: habit.target } : {}),
          ...(habit.reminderTime ? { reminderTime: habit.reminderTime } : {}),
          startDate: habit.startDate,
          isActive: active,
        }),
      );
    },

    toggleHabit: (habitId, date) => {
      const habit = get().habits.find((item) => item.id === habitId);
      if (!habit) {
        set({ error: 'This habit is no longer available.' });
        return Promise.resolve(false);
      }
      const completionDate = date ?? getLocalDateKey(new Date());
      const completed = habit.completedDates.includes(completionDate);
      return runMutation(habitId, (uid) =>
        setHabitCompletion(uid, habitId, completionDate, !completed),
      );
    },

    deleteHabit: (id) => runMutation(id, (uid) => deleteUserHabit(uid, id)),
    clearError: () => set({ error: null }),
  };
});
