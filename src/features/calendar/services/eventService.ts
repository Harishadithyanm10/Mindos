import { FirebaseError } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type {
  CalendarEvent,
  CalendarEventInput,
} from '@/features/calendar/types/event.types';
import { getFirestoreInstance } from '@/services/firebase/firestore';

type EventDocument = Record<string, unknown>;

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const EVENT_COLORS = [
  '#9B87FF',
  '#6ED6C3',
  '#F2B866',
  '#F07178',
  '#62A8FF',
] as const;

function isRecord(value: unknown): value is EventDocument {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidDate(value: string): boolean {
  if (!datePattern.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function validateInput(input: CalendarEventInput): Required<
  Pick<CalendarEventInput, 'title' | 'description' | 'startDate' | 'endDate' | 'color'>
> & {
  startTime: string | null;
  endTime: string | null;
} {
  const title = input.title.trim();
  const description = input.description?.trim() ?? '';
  const startDate = input.startDate;
  const endDate = input.endDate;
  const startTime = input.startTime || null;
  const endTime = input.endTime || null;
  const color = input.color;

  if (!title || title.length > 160) {
    throw new Error('Event titles must be between 1 and 160 characters.');
  }
  if (description.length > 3000) {
    throw new Error('Event descriptions can’t exceed 3,000 characters.');
  }
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    throw new Error('Enter valid event dates in YYYY-MM-DD format.');
  }
  if (startTime && !timePattern.test(startTime)) {
    throw new Error('Enter a valid start time in HH:MM format.');
  }
  if (endTime && !timePattern.test(endTime)) {
    throw new Error('Enter a valid end time in HH:MM format.');
  }
  if (endDate < startDate) {
    throw new Error('The event end date cannot be before its start date.');
  }
  if (
    endDate === startDate &&
    (startTime || endTime) &&
    (endTime ?? '23:59') < (startTime ?? '00:00')
  ) {
    throw new Error('The event end time cannot be before its start time.');
  }
  if (!(EVENT_COLORS as readonly string[]).includes(color)) {
    throw new Error('Choose a valid event color.');
  }

  return { title, description, startDate, endDate, startTime, endTime, color };
}

function userEventsCollection(uid: string) {
  if (!uid.trim()) throw new Error('Sign in before managing calendar events.');
  return collection(getFirestoreInstance(), 'users', uid, 'events');
}

function parseEvent(id: string, value: unknown): CalendarEvent {
  if (!isRecord(value)) {
    throw new Error('An event in Firestore has an invalid document shape.');
  }
  if (
    value.id !== id ||
    typeof value.title !== 'string' ||
    !value.title.trim() ||
    typeof value.description !== 'string' ||
    typeof value.startDate !== 'string' ||
    !isValidDate(value.startDate) ||
    typeof value.endDate !== 'string' ||
    !isValidDate(value.endDate) ||
    !(value.startTime === null || typeof value.startTime === 'string') ||
    !(value.endTime === null || typeof value.endTime === 'string') ||
    typeof value.color !== 'string' ||
    !(EVENT_COLORS as readonly string[]).includes(value.color) ||
    !(value.createdAt instanceof Timestamp) ||
    !(value.updatedAt instanceof Timestamp)
  ) {
    throw new Error('An event in Firestore has invalid field values.');
  }

  const startTime = value.startTime;
  const endTime = value.endTime;
  const input = validateInput({
    title: value.title,
    description: value.description,
    startDate: value.startDate,
    endDate: value.endDate,
    startTime: typeof startTime === 'string' ? startTime : null,
    endTime: typeof endTime === 'string' ? endTime : null,
    color: value.color,
  });

  return {
    id,
    title: input.title,
    description: input.description,
    startDate: input.startDate,
    endDate: input.endDate,
    ...(input.startTime ? { startTime: input.startTime } : {}),
    ...(input.endTime ? { endTime: input.endTime } : {}),
    color: input.color,
    createdAt: value.createdAt.toDate().toISOString(),
    updatedAt: value.updatedAt.toDate().toISOString(),
  };
}

export function subscribeToUserEvents(
  uid: string,
  onEvents: (events: CalendarEvent[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const eventsQuery = query(
    userEventsCollection(uid),
    orderBy('startDate', 'asc'),
  );

  return onSnapshot(
    eventsQuery,
    { includeMetadataChanges: false },
    (snapshot) => {
      try {
        onEvents(
          snapshot.docs.map((event) =>
            parseEvent(
              event.id,
              event.data({ serverTimestamps: 'estimate' }),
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

export async function createUserEvent(
  uid: string,
  input: CalendarEventInput,
): Promise<string> {
  const event = validateInput(input);
  const eventRef = doc(userEventsCollection(uid));
  await setDoc(eventRef, {
    id: eventRef.id,
    ...event,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return eventRef.id;
}

export async function updateUserEvent(
  uid: string,
  eventId: string,
  input: CalendarEventInput,
): Promise<void> {
  if (!eventId.trim()) throw new Error('An event ID is required.');
  const event = validateInput(input);
  await updateDoc(doc(userEventsCollection(uid), eventId), {
    ...event,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteUserEvent(
  uid: string,
  eventId: string,
): Promise<void> {
  if (!eventId.trim()) throw new Error('An event ID is required.');
  await deleteDoc(doc(userEventsCollection(uid), eventId));
}

export function getEventErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
      return 'You don’t have permission to access these events. Sign in again and retry.';
    }
    if (
      error.code === 'unavailable' ||
      error.code === 'deadline-exceeded' ||
      error.code === 'network-request-failed'
    ) {
      return 'Calendar events are temporarily unavailable. Check your connection and try again.';
    }
    if (error.code === 'not-found') {
      return 'This event no longer exists.';
    }
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong while managing calendar events.';
}
