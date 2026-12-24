import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import {
  createUserFocusSession,
  getFocusErrorMessage,
  subscribeToFocusSessions,
  updateUserFocusSession,
} from '@/features/focus/services/focusService';
import type {
  ActiveFocusSession,
  FocusSession,
  FocusSessionType,
} from '@/features/focus/types/focus.types';

const activeSessionStorageKey = (uid: string) => `mindos-focus-active:${uid}`;

interface FocusState {
  sessions: FocusSession[];
  activeSession: ActiveFocusSession | null;
  isLoading: boolean;
  isStarting: boolean;
  isMutating: boolean;
  error: string | null;
  userId: string | null;
  listenerGeneration: number;
  unsubscribe: (() => void) | null;
  listenToFocusSessions: (uid: string) => void;
  stopListening: (uid?: string) => void;
  startSession: (
    type: FocusSessionType,
    duration: number,
    relatedTaskId?: string | null,
  ) => Promise<boolean>;
  pauseSession: () => Promise<boolean>;
  resumeSession: () => Promise<boolean>;
  resetSession: () => Promise<boolean>;
  refreshTimer: () => void;
  clearError: () => void;
}

function isActiveSession(value: unknown, uid: string): value is ActiveFocusSession {
  if (!value || typeof value !== 'object') return false;
  const session = value as Partial<ActiveFocusSession>;
  return (
    session.userId === uid &&
    typeof session.id === 'string' &&
    (session.type === 'focus' ||
      session.type === 'shortBreak' ||
      session.type === 'longBreak') &&
    Number.isInteger(session.duration) &&
    Number.isInteger(session.remainingSeconds) &&
    typeof session.startedAt === 'string' &&
    (session.endsAt === null || typeof session.endsAt === 'number') &&
    (session.status === 'running' || session.status === 'paused') &&
    (session.relatedTaskId === null ||
      typeof session.relatedTaskId === 'string')
  );
}

async function saveActiveSession(session: ActiveFocusSession): Promise<void> {
  await AsyncStorage.setItem(
    activeSessionStorageKey(session.userId),
    JSON.stringify(session),
  );
}

async function clearSavedActiveSession(uid: string): Promise<void> {
  await AsyncStorage.removeItem(activeSessionStorageKey(uid));
}

export const useFocusStore = create<FocusState>((set, get) => {
  let completionInFlight = false;

  const setErrorIfCurrent = (
    uid: string,
    generation: number,
    error: unknown,
  ) => {
    if (
      get().userId === uid &&
      get().listenerGeneration === generation
    ) {
      set({ error: getFocusErrorMessage(error) });
    }
  };

  const finishSession = async (
    session: ActiveFocusSession,
    generation: number,
  ) => {
    if (completionInFlight || session.status !== 'running') return;
    completionInFlight = true;
    try {
      await updateUserFocusSession(
        session.userId,
        session.id,
        'completed',
        session.duration,
      );
      if (
        get().userId !== session.userId ||
        get().listenerGeneration !== generation
      ) {
        return;
      }
      await clearSavedActiveSession(session.userId);
      set({ activeSession: null, error: null });
    } catch (error) {
      setErrorIfCurrent(session.userId, generation, error);
    } finally {
      completionInFlight = false;
    }
  };

  return {
    sessions: [],
    activeSession: null,
    isLoading: false,
    isStarting: false,
    isMutating: false,
    error: null,
    userId: null,
    listenerGeneration: 0,
    unsubscribe: null,

    listenToFocusSessions: (uid) => {
      const current = get();
      if (current.userId === uid && current.unsubscribe) return;
      current.unsubscribe?.();

      const generation = current.listenerGeneration + 1;
      set({
        sessions: [],
        activeSession: null,
        isLoading: true,
        isStarting: false,
        isMutating: false,
        error: null,
        userId: uid,
        listenerGeneration: generation,
        unsubscribe: null,
      });

      void AsyncStorage.getItem(activeSessionStorageKey(uid))
        .then((storedValue) => {
          if (
            get().userId !== uid ||
            get().listenerGeneration !== generation ||
            !storedValue
          ) {
            return;
          }
          const parsed: unknown = JSON.parse(storedValue);
          if (isActiveSession(parsed, uid)) {
            set({ activeSession: parsed });
            get().refreshTimer();
          } else {
            return clearSavedActiveSession(uid);
          }
          return undefined;
        })
        .catch((error: unknown) => setErrorIfCurrent(uid, generation, error));

      try {
        const unsubscribe = subscribeToFocusSessions(
          uid,
          (sessions) => {
            if (
              get().userId !== uid ||
              get().listenerGeneration !== generation
            ) {
              return;
            }
            set({ sessions, isLoading: false, error: null });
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
              error: getFocusErrorMessage(error),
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
        setErrorIfCurrent(uid, generation, error);
        set({ isLoading: false });
      }
    },

    stopListening: (uid) => {
      const current = get();
      if (uid && current.userId !== uid) return;
      current.unsubscribe?.();
      set({
        sessions: [],
        activeSession: null,
        isLoading: false,
        isStarting: false,
        isMutating: false,
        error: null,
        userId: null,
        listenerGeneration: current.listenerGeneration + 1,
        unsubscribe: null,
      });
    },

    startSession: async (type, duration, relatedTaskId = null) => {
      const { userId, activeSession, isStarting, listenerGeneration } = get();
      if (!userId) {
        set({ error: 'Sign in before starting a focus session.' });
        return false;
      }
      if (isStarting || activeSession) return false;
      set({ isStarting: true, error: null });
      const startedAt = new Date();

      try {
        const id = await createUserFocusSession(userId, {
          type,
          duration,
          startedAt,
          relatedTaskId,
        });
        if (
          get().userId !== userId ||
          get().listenerGeneration !== listenerGeneration
        ) {
          return false;
        }
        const active: ActiveFocusSession = {
          id,
          userId,
          type,
          duration,
          remainingSeconds: duration,
          startedAt: startedAt.toISOString(),
          endsAt: startedAt.getTime() + duration * 1000,
          pausedDuration: 0,
          status: 'running',
          relatedTaskId,
        };
        await saveActiveSession(active);
        set({ activeSession: active, error: null });
        return true;
      } catch (error) {
        setErrorIfCurrent(userId, listenerGeneration, error);
        return false;
      } finally {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ isStarting: false });
        }
      }
    },

    pauseSession: async () => {
      const { activeSession, userId, listenerGeneration, isMutating } = get();
      if (
        !activeSession ||
        activeSession.status !== 'running' ||
        isMutating ||
        !userId
      ) {
        return false;
      }
      const now = Date.now();
      const remainingSeconds = Math.max(
        0,
        Math.ceil(((activeSession.endsAt ?? now) - now) / 1000),
      );
      if (remainingSeconds === 0) {
        void finishSession(activeSession, listenerGeneration);
        return false;
      }
      const paused: ActiveFocusSession = {
        ...activeSession,
        remainingSeconds,
        endsAt: null,
        status: 'paused',
      };
      set({ isMutating: true, error: null });
      try {
        await updateUserFocusSession(
          userId,
          activeSession.id,
          'paused',
          activeSession.duration - remainingSeconds,
        );
        await saveActiveSession(paused);
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ activeSession: paused });
          return true;
        }
        return false;
      } catch (error) {
        setErrorIfCurrent(userId, listenerGeneration, error);
        return false;
      } finally {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ isMutating: false });
        }
      }
    },

    resumeSession: async () => {
      const { activeSession, userId, listenerGeneration, isMutating } = get();
      if (
        !activeSession ||
        activeSession.status !== 'paused' ||
        isMutating ||
        !userId
      ) {
        return false;
      }
      if (activeSession.remainingSeconds <= 0) {
        void finishSession(
          { ...activeSession, status: 'running' },
          listenerGeneration,
        );
        return false;
      }
      set({ isMutating: true, error: null });
      const resumed: ActiveFocusSession = {
        ...activeSession,
        endsAt: Date.now() + activeSession.remainingSeconds * 1000,
        status: 'running',
      };
      try {
        await updateUserFocusSession(
          userId,
          activeSession.id,
          'running',
          activeSession.duration - activeSession.remainingSeconds,
        );
        await saveActiveSession(resumed);
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ activeSession: resumed });
          return true;
        }
        return false;
      } catch (error) {
        setErrorIfCurrent(userId, listenerGeneration, error);
        return false;
      } finally {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ isMutating: false });
        }
      }
    },

    resetSession: async () => {
      const { activeSession, userId, listenerGeneration, isMutating } = get();
      if (!activeSession || !userId || isMutating) return false;
      set({ isMutating: true, error: null });
      const remainingSeconds =
        activeSession.status === 'running'
          ? Math.max(
              0,
              Math.ceil(
                ((activeSession.endsAt ?? Date.now()) - Date.now()) / 1000,
              ),
            )
          : activeSession.remainingSeconds;
      try {
        await updateUserFocusSession(
          userId,
          activeSession.id,
          'abandoned',
          activeSession.duration - remainingSeconds,
        );
        await clearSavedActiveSession(userId);
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ activeSession: null });
          return true;
        }
        return false;
      } catch (error) {
        setErrorIfCurrent(userId, listenerGeneration, error);
        return false;
      } finally {
        if (
          get().userId === userId &&
          get().listenerGeneration === listenerGeneration
        ) {
          set({ isMutating: false });
        }
      }
    },

    refreshTimer: () => {
      const { activeSession, listenerGeneration } = get();
      if (!activeSession || activeSession.status !== 'running') return;
      const remainingSeconds = Math.max(
        0,
        Math.ceil(((activeSession.endsAt ?? Date.now()) - Date.now()) / 1000),
      );
      if (remainingSeconds === 0) {
        void finishSession(activeSession, listenerGeneration);
        return;
      }
      if (remainingSeconds !== activeSession.remainingSeconds) {
        set({
          activeSession: { ...activeSession, remainingSeconds },
        });
      }
    },

    clearError: () => set({ error: null }),
  };
});
