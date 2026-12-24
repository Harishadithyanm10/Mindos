import { create } from 'zustand';
import type {
  CreateTaskInput,
  Task,
  TaskFilter,
  UpdateTaskInput,
} from '@/features/tasks/types/task.types';
import {
  createUserTask,
  deleteUserTask,
  getTaskErrorMessage,
  subscribeToUserTasks,
  updateUserTask,
} from '@/features/tasks/services/taskService';

interface TaskState {
  tasks: Task[];
  isLoading: boolean;
  isAdding: boolean;
  pendingTaskIds: string[];
  error: string | null;
  userId: string | null;
  selectedFilter: TaskFilter;
  searchQuery: string;
  listenerGeneration: number;
  unsubscribe: (() => void) | null;
  listenToTasks: (uid: string) => void;
  stopListening: (uid?: string) => void;
  addTask: (input: CreateTaskInput) => Promise<boolean>;
  updateTask: (id: string, updates: UpdateTaskInput) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  toggleTask: (id: string) => Promise<boolean>;
  setSelectedFilter: (filter: TaskFilter) => void;
  setSearchQuery: (query: string) => void;
  clearError: () => void;
}

export const useTaskStore = create<TaskState>((set, get) => {
  const runMutation = async (
    taskId: string,
    operation: (uid: string) => Promise<void>,
  ): Promise<boolean> => {
    const { userId, pendingTaskIds, listenerGeneration } = get();
    if (!userId) {
      set({ error: 'Sign in before managing tasks.' });
      return false;
    }
    if (pendingTaskIds.includes(taskId)) return false;

    set({
      error: null,
      pendingTaskIds: [...pendingTaskIds, taskId],
    });

    try {
      await operation(userId);
      return true;
    } catch (error) {
      if (
        get().userId === userId &&
        get().listenerGeneration === listenerGeneration
      ) {
        set({ error: getTaskErrorMessage(error) });
      }
      return false;
    } finally {
      const current = get();
      if (
        current.userId === userId &&
        current.listenerGeneration === listenerGeneration
      ) {
        set({
          pendingTaskIds: current.pendingTaskIds.filter((id) => id !== taskId),
        });
      }
    }
  };

  return {
    tasks: [],
    isLoading: false,
    isAdding: false,
    pendingTaskIds: [],
    error: null,
    userId: null,
    selectedFilter: 'all',
    searchQuery: '',
    listenerGeneration: 0,
    unsubscribe: null,

    listenToTasks: (uid) => {
      const current = get();
      if (current.userId === uid && current.unsubscribe) return;

      current.unsubscribe?.();
      const generation = current.listenerGeneration + 1;
      set({
        tasks: [],
        isLoading: true,
        isAdding: false,
        pendingTaskIds: [],
        error: null,
        userId: uid,
        selectedFilter: 'all',
        searchQuery: '',
        listenerGeneration: generation,
        unsubscribe: null,
      });

      try {
        const unsubscribe = subscribeToUserTasks(
          uid,
          (tasks) => {
            if (
              get().userId !== uid ||
              get().listenerGeneration !== generation
            ) {
              return;
            }
            set({ tasks, isLoading: false, error: null });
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
              error: getTaskErrorMessage(error),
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
            error: getTaskErrorMessage(error),
          });
        }
      }
    },

    stopListening: (uid) => {
      const current = get();
      if (uid && current.userId !== uid) return;
      current.unsubscribe?.();
      set({
        tasks: [],
        isLoading: false,
        isAdding: false,
        pendingTaskIds: [],
        error: null,
        userId: null,
        selectedFilter: 'all',
        searchQuery: '',
        listenerGeneration: current.listenerGeneration + 1,
        unsubscribe: null,
      });
    },

    addTask: async (input) => {
      const { userId, isAdding, listenerGeneration } = get();
      if (!userId) {
        set({ error: 'Sign in before creating a task.' });
        return false;
      }
      if (isAdding) return false;

      set({ isAdding: true, error: null });
      try {
        await createUserTask(userId, input);
        return true;
      } catch (error) {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ error: getTaskErrorMessage(error) });
        }
        return false;
      } finally {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ isAdding: false });
        }
      }
    },

    updateTask: (id, updates) =>
      runMutation(id, (uid) => updateUserTask(uid, id, updates)),

    deleteTask: (id) => runMutation(id, (uid) => deleteUserTask(uid, id)),

    toggleTask: (id) => {
      const task = get().tasks.find((item) => item.id === id);
      if (!task) {
        set({ error: 'This task is no longer available.' });
        return Promise.resolve(false);
      }
      return runMutation(id, (uid) =>
        updateUserTask(uid, id, {
          status: task.status === 'completed' ? 'pending' : 'completed',
        }),
      );
    },

    setSelectedFilter: (selectedFilter) => set({ selectedFilter }),
    setSearchQuery: (searchQuery) => set({ searchQuery }),
    clearError: () => set({ error: null }),
  };
});
