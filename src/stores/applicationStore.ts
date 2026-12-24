import { create } from 'zustand';
import type {
  JobApplication,
  JobApplicationInput,
} from '@/features/career/types/application.types';
import {
  createUserApplication,
  deleteUserApplication,
  getApplicationErrorMessage,
  subscribeToUserApplications,
  updateUserApplication,
} from '@/features/career/services/applicationService';

interface ApplicationState {
  applications: JobApplication[];
  isLoading: boolean;
  isCreating: boolean;
  pendingApplicationIds: string[];
  error: string | null;
  userId: string | null;
  listenerGeneration: number;
  unsubscribe: (() => void) | null;
  listenToApplications: (uid: string) => void;
  stopListening: (uid?: string) => void;
  addApplication: (input: JobApplicationInput) => Promise<string | null>;
  updateApplication: (
    id: string,
    input: JobApplicationInput,
  ) => Promise<boolean>;
  deleteApplication: (id: string) => Promise<boolean>;
  clearError: () => void;
}

export const useApplicationStore = create<ApplicationState>((set, get) => {
  const runMutation = async (
    applicationId: string,
    operation: (uid: string) => Promise<void>,
  ): Promise<boolean> => {
    const { userId, pendingApplicationIds, listenerGeneration } = get();
    if (!userId) {
      set({ error: 'Sign in before managing applications.' });
      return false;
    }
    if (pendingApplicationIds.includes(applicationId)) return false;
    set({
      error: null,
      pendingApplicationIds: [...pendingApplicationIds, applicationId],
    });

    try {
      await operation(userId);
      return true;
    } catch (error) {
      if (
        get().userId === userId &&
        get().listenerGeneration === listenerGeneration
      ) {
        set({ error: getApplicationErrorMessage(error) });
      }
      return false;
    } finally {
      const current = get();
      if (
        current.userId === userId &&
        current.listenerGeneration === listenerGeneration
      ) {
        set({
          pendingApplicationIds: current.pendingApplicationIds.filter(
            (id) => id !== applicationId,
          ),
        });
      }
    }
  };

  return {
    applications: [],
    isLoading: false,
    isCreating: false,
    pendingApplicationIds: [],
    error: null,
    userId: null,
    listenerGeneration: 0,
    unsubscribe: null,

    listenToApplications: (uid) => {
      const current = get();
      if (current.userId === uid && current.unsubscribe) return;
      current.unsubscribe?.();

      const generation = current.listenerGeneration + 1;
      set({
        applications: [],
        isLoading: true,
        isCreating: false,
        pendingApplicationIds: [],
        error: null,
        userId: uid,
        listenerGeneration: generation,
        unsubscribe: null,
      });

      try {
        const unsubscribe = subscribeToUserApplications(
          uid,
          (applications) => {
            if (
              get().userId !== uid ||
              get().listenerGeneration !== generation
            ) {
              return;
            }
            set({ applications, isLoading: false, error: null });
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
              error: getApplicationErrorMessage(error),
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
            error: getApplicationErrorMessage(error),
          });
        }
      }
    },

    stopListening: (uid) => {
      const current = get();
      if (uid && current.userId !== uid) return;
      current.unsubscribe?.();
      set({
        applications: [],
        isLoading: false,
        isCreating: false,
        pendingApplicationIds: [],
        error: null,
        userId: null,
        listenerGeneration: current.listenerGeneration + 1,
        unsubscribe: null,
      });
    },

    addApplication: async (input) => {
      const { userId, isCreating, listenerGeneration } = get();
      if (!userId) {
        set({ error: 'Sign in before creating an application.' });
        return null;
      }
      if (isCreating) return null;
      set({ isCreating: true, error: null });
      try {
        return await createUserApplication(userId, input);
      } catch (error) {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ error: getApplicationErrorMessage(error) });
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

    updateApplication: (id, input) =>
      runMutation(id, (uid) => updateUserApplication(uid, id, input)),
    deleteApplication: (id) =>
      runMutation(id, (uid) => deleteUserApplication(uid, id)),
    clearError: () => set({ error: null }),
  };
});
