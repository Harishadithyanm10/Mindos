import { FirebaseError } from 'firebase/app';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type {
  FocusSession,
  FocusSessionStatus,
  FocusSessionType,
} from '@/features/focus/types/focus.types';
import { getFirestoreInstance } from '@/services/firebase/firestore';

type FocusDocument = Record<string, unknown>;

const sessionTypes: FocusSessionType[] = ['focus', 'shortBreak', 'longBreak'];
const sessionStatuses: FocusSessionStatus[] = [
  'running',
  'paused',
  'completed',
  'abandoned',
];

function isRecord(value: unknown): value is FocusDocument {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function timestampToIso(value: unknown, field: string): string {
  if (!(value instanceof Timestamp)) {
    throw new Error(
      `Focus session data is invalid: ${field} must be a Firestore timestamp.`,
    );
  }
  return value.toDate().toISOString();
}

function userFocusSessions(uid: string) {
  if (!uid.trim()) throw new Error('Sign in before managing focus sessions.');
  return collection(getFirestoreInstance(), 'users', uid, 'focusSessions');
}

function parseFocusSession(id: string, value: unknown): FocusSession {
  if (!isRecord(value)) {
    throw new Error('A focus session has an invalid Firestore document shape.');
  }
  if (
    value.id !== id ||
    !sessionTypes.includes(value.type as FocusSessionType) ||
    !Number.isInteger(value.duration) ||
    (value.duration as number) < 60 ||
    (value.duration as number) > 14400 ||
    !Number.isInteger(value.actualDuration) ||
    (value.actualDuration as number) < 0 ||
    (value.actualDuration as number) > (value.duration as number) ||
    !sessionStatuses.includes(value.status as FocusSessionStatus) ||
    !(value.relatedTaskId === null || typeof value.relatedTaskId === 'string') ||
    !(value.completedAt === null || value.completedAt instanceof Timestamp)
  ) {
    throw new Error('A focus session has invalid Firestore field values.');
  }

  return {
    id,
    type: value.type as FocusSessionType,
    duration: value.duration as number,
    actualDuration: value.actualDuration as number,
    startedAt: timestampToIso(value.startedAt, 'startedAt'),
    completedAt:
      value.completedAt instanceof Timestamp
        ? value.completedAt.toDate().toISOString()
        : null,
    status: value.status as FocusSessionStatus,
    relatedTaskId: value.relatedTaskId as string | null,
    createdAt: timestampToIso(value.createdAt, 'createdAt'),
    updatedAt: timestampToIso(value.updatedAt, 'updatedAt'),
  };
}

export function subscribeToFocusSessions(
  uid: string,
  onSessions: (sessions: FocusSession[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const sessionsQuery = query(
    userFocusSessions(uid),
    orderBy('startedAt', 'desc'),
    limit(100),
  );

  return onSnapshot(
    sessionsQuery,
    { includeMetadataChanges: false },
    (snapshot) => {
      try {
        onSessions(
          snapshot.docs.map((session) =>
            parseFocusSession(
              session.id,
              session.data({ serverTimestamps: 'estimate' }),
            ),
          ),
        );
      } catch (error) {
        onError(error);
      }
    },
    onError,
  );
}

export async function createUserFocusSession(
  uid: string,
  input: {
    type: FocusSessionType;
    duration: number;
    startedAt: Date;
    relatedTaskId: string | null;
  },
): Promise<string> {
  if (!sessionTypes.includes(input.type)) {
    throw new Error('Choose a valid focus session type.');
  }
  if (
    !Number.isInteger(input.duration) ||
    input.duration < 60 ||
    input.duration > 14400
  ) {
    throw new Error('Focus sessions must be between 1 minute and 4 hours.');
  }
  if (
    input.relatedTaskId !== null &&
    (typeof input.relatedTaskId !== 'string' || input.relatedTaskId.length > 128)
  ) {
    throw new Error('Choose a valid related task.');
  }
  if (Number.isNaN(input.startedAt.getTime())) {
    throw new Error('A valid session start time is required.');
  }

  const sessionRef = doc(userFocusSessions(uid));
  await setDoc(sessionRef, {
    id: sessionRef.id,
    type: input.type,
    duration: input.duration,
    actualDuration: 0,
    startedAt: Timestamp.fromDate(input.startedAt),
    completedAt: null,
    status: 'running',
    relatedTaskId: input.relatedTaskId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return sessionRef.id;
}

export async function updateUserFocusSession(
  uid: string,
  sessionId: string,
  status: FocusSessionStatus,
  actualDuration: number,
): Promise<void> {
  if (!sessionId.trim()) throw new Error('A focus session ID is required.');
  if (!sessionStatuses.includes(status)) {
    throw new Error('Choose a valid focus session status.');
  }
  if (!Number.isInteger(actualDuration) || actualDuration < 0) {
    throw new Error('Focus session duration must be a non-negative number.');
  }

  await updateDoc(doc(userFocusSessions(uid), sessionId), {
    status,
    actualDuration,
    completedAt: status === 'completed' ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  });
}

export function getFocusErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
      return 'You don’t have permission to access focus sessions. Sign in again and retry.';
    }
    if (
      error.code === 'unavailable' ||
      error.code === 'deadline-exceeded' ||
      error.code === 'network-request-failed'
    ) {
      return 'Focus sessions are temporarily unavailable. Check your connection and try again.';
    }
    if (error.code === 'not-found') return 'This focus session no longer exists.';
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong while managing focus sessions.';
}
