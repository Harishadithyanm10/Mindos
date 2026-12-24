import { FirebaseError } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import type {
  Habit,
  HabitCompletion,
  HabitFrequency,
  HabitInput,
} from '@/features/habits/types/habit.types';
import {
  isHabitScheduledOn,
  isValidHabitFrequency,
} from '@/features/habits/utils/habitDates';
import { getFirestoreInstance } from '@/services/firebase/firestore';

type HabitDocument = Record<string, unknown>;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const HABIT_COLORS = [
  '#9B87FF',
  '#6ED6C3',
  '#62A8FF',
  '#F2B866',
  '#F07178',
  '#F59E0B',
] as const;
export const HABIT_ICONS = [
  'droplets',
  'dumbbell',
  'book-open',
  'flame',
  'heart',
  'moon',
  'sparkles',
  'leaf',
] as const;
export const HABIT_CATEGORIES = [
  'Health',
  'Mindfulness',
  'Learning',
  'Fitness',
  'Productivity',
  'Personal',
] as const;

function isRecord(value: unknown): value is HabitDocument {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function validateInput(input: HabitInput): HabitInput {
  const name = input.name.trim();
  const description = input.description?.trim() ?? '';
  const category = input.category.trim();
  const target = input.target;
  const reminderTime = input.reminderTime?.trim() ?? '';

  if (!name || name.length > 100) {
    throw new Error('Habit names must be between 1 and 100 characters.');
  }
  if (description.length > 2000) {
    throw new Error('Habit descriptions can’t exceed 2,000 characters.');
  }
  if (!category || category.length > 60) {
    throw new Error('Choose a habit category up to 60 characters long.');
  }
  if (!(HABIT_ICONS as readonly string[]).includes(input.icon)) {
    throw new Error('Choose a valid habit icon.');
  }
  if (!(HABIT_COLORS as readonly string[]).includes(input.color)) {
    throw new Error('Choose a valid habit color.');
  }
  if (!isValidHabitFrequency(input.frequency)) {
    throw new Error('Choose a valid habit schedule.');
  }
  if (
    target !== undefined &&
    (!Number.isInteger(target) || target < 1 || target > 10000)
  ) {
    throw new Error('A daily target must be a whole number between 1 and 10,000.');
  }
  if (reminderTime && !TIME_PATTERN.test(reminderTime)) {
    throw new Error('Enter a reminder time in 24-hour HH:MM format.');
  }
  if (!isValidDate(input.startDate)) {
    throw new Error('Enter a valid start date in YYYY-MM-DD format.');
  }

  return {
    name,
    description,
    icon: input.icon,
    category,
    color: input.color,
    frequency: {
      type: input.frequency.type,
      weekdays: [...input.frequency.weekdays].sort((a, b) => a - b),
      ...(input.frequency.type === 'custom'
        ? { intervalWeeks: input.frequency.intervalWeeks ?? 1 }
        : {}),
    },
    ...(target === undefined ? {} : { target }),
    ...(reminderTime ? { reminderTime } : {}),
    startDate: input.startDate,
    isActive: input.isActive ?? true,
  };
}

function habitsCollection(uid: string) {
  if (!uid.trim()) throw new Error('Sign in before managing habits.');
  return collection(getFirestoreInstance(), 'users', uid, 'habits');
}

function parseFrequency(value: unknown): HabitFrequency {
  if (!isRecord(value)) throw new Error('A habit has an invalid schedule.');
  const frequency = value as unknown as HabitFrequency;
  if (!isValidHabitFrequency(frequency)) {
    throw new Error('A habit has an invalid schedule.');
  }
  return {
    type: frequency.type,
    weekdays: [...frequency.weekdays],
    ...(frequency.type === 'custom'
      ? { intervalWeeks: frequency.intervalWeeks }
      : {}),
  };
}

function parseHabit(uid: string, id: string, value: unknown): Habit {
  if (!isRecord(value)) throw new Error('A habit has an invalid document shape.');
  const frequency = parseFrequency(value.frequency);
  if (
    value.id !== id ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    typeof value.description !== 'string' ||
    typeof value.icon !== 'string' ||
    !(HABIT_ICONS as readonly string[]).includes(value.icon) ||
    typeof value.category !== 'string' ||
    typeof value.color !== 'string' ||
    !(HABIT_COLORS as readonly string[]).includes(value.color) ||
    !(value.target === null ||
      (typeof value.target === 'number' &&
        Number.isInteger(value.target) &&
        value.target >= 1)) ||
    !(value.reminderTime === null ||
      (typeof value.reminderTime === 'string' &&
        TIME_PATTERN.test(value.reminderTime))) ||
    typeof value.startDate !== 'string' ||
    !isValidDate(value.startDate) ||
    typeof value.isActive !== 'boolean' ||
    !(value.createdAt instanceof Timestamp) ||
    !(value.updatedAt instanceof Timestamp)
  ) {
    throw new Error('A habit in Firestore has invalid field values.');
  }

  return {
    id,
    userId: uid,
    name: value.name,
    title: value.name,
    description: value.description,
    icon: value.icon,
    category: value.category,
    color: value.color,
    frequency,
    ...(typeof value.target === 'number' ? { target: value.target } : {}),
    ...(typeof value.reminderTime === 'string'
      ? { reminderTime: value.reminderTime }
      : {}),
    startDate: value.startDate,
    isActive: value.isActive,
    createdAt: value.createdAt.toDate().toISOString(),
    updatedAt: value.updatedAt.toDate().toISOString(),
    completedDates: [],
  };
}

function parseCompletion(
  completionId: string,
  value: unknown,
): HabitCompletion {
  if (
    !isRecord(value) ||
    value.date !== completionId ||
    !isValidDate(completionId) ||
    !(value.completedAt instanceof Timestamp) ||
    !(value.value === undefined ||
      (typeof value.value === 'number' &&
        Number.isFinite(value.value) &&
        value.value > 0))
  ) {
    throw new Error('A habit completion in Firestore has invalid field values.');
  }
  return {
    date: completionId,
    completedAt: value.completedAt.toDate().toISOString(),
    ...(typeof value.value === 'number' ? { value: value.value } : {}),
  };
}

export function subscribeToUserHabits(
  uid: string,
  onHabits: (habits: Habit[]) => void,
  onError: (error: unknown) => void,
): () => void {
  return onSnapshot(
    query(habitsCollection(uid), orderBy('createdAt', 'desc')),
    { includeMetadataChanges: false },
    (snapshot) => {
      try {
        onHabits(
          snapshot.docs.map((item) =>
            parseHabit(
              uid,
              item.id,
              item.data({ serverTimestamps: 'estimate' }),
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

export function subscribeToHabitCompletions(
  uid: string,
  habitId: string,
  onCompletions: (completions: HabitCompletion[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const completions = collection(habitsCollection(uid), habitId, 'completions');
  return onSnapshot(
    query(completions, orderBy('date', 'asc')),
    { includeMetadataChanges: false },
    (snapshot) => {
      try {
        onCompletions(
          snapshot.docs.map((item) =>
            parseCompletion(
              item.id,
              item.data({ serverTimestamps: 'estimate' }),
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

export async function createUserHabit(
  uid: string,
  input: HabitInput,
): Promise<string> {
  const habit = validateInput(input);
  const habitRef = doc(habitsCollection(uid));
  await setDoc(habitRef, {
    id: habitRef.id,
    name: habit.name,
    description: habit.description,
    icon: habit.icon,
    category: habit.category,
    color: habit.color,
    frequency: habit.frequency,
    target: habit.target ?? null,
    reminderTime: habit.reminderTime ?? null,
    startDate: habit.startDate,
    isActive: habit.isActive,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return habitRef.id;
}

export async function updateUserHabit(
  uid: string,
  habitId: string,
  input: HabitInput,
): Promise<void> {
  if (!habitId.trim()) throw new Error('A habit ID is required.');
  const habit = validateInput(input);
  await updateDoc(doc(habitsCollection(uid), habitId), {
    name: habit.name,
    description: habit.description,
    icon: habit.icon,
    category: habit.category,
    color: habit.color,
    frequency: habit.frequency,
    target: habit.target ?? null,
    reminderTime: habit.reminderTime ?? null,
    startDate: habit.startDate,
    isActive: habit.isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function setHabitCompletion(
  uid: string,
  habitId: string,
  date: string,
  completed: boolean,
): Promise<void> {
  if (!isValidDate(date)) throw new Error('A valid completion date is required.');
  const habitRef = doc(habitsCollection(uid), habitId);
  const completionRef = doc(habitRef, 'completions', date);
  await runTransaction(getFirestoreInstance(), async (transaction) => {
    const [habitSnapshot, completionSnapshot] = await Promise.all([
      transaction.get(habitRef),
      transaction.get(completionRef),
    ]);
    if (!habitSnapshot.exists()) throw new Error('This habit no longer exists.');
    const habit = parseHabit(
      uid,
      habitSnapshot.id,
      habitSnapshot.data({ serverTimestamps: 'estimate' }),
    );

    if (completed) {
      if (!habit.isActive) throw new Error('Archived habits cannot be completed.');
      if (!isHabitScheduledOn(habit.frequency, habit.startDate, date)) {
        throw new Error('This habit is not scheduled for that day.');
      }
      if (!completionSnapshot.exists()) {
        transaction.set(completionRef, {
          date,
          completedAt: serverTimestamp(),
          ...(habit.target ? { value: habit.target } : {}),
        });
      }
    } else if (completionSnapshot.exists()) {
      transaction.delete(completionRef);
    }
  });
}

export async function deleteUserHabit(
  uid: string,
  habitId: string,
): Promise<void> {
  if (!habitId.trim()) throw new Error('A habit ID is required.');
  const habitRef = doc(habitsCollection(uid), habitId);
  const completionsRef = collection(habitRef, 'completions');

  while (true) {
    const snapshot = await getDocs(query(completionsRef, limit(400)));
    if (snapshot.empty) break;
    const batch = writeBatch(getFirestoreInstance());
    snapshot.docs.forEach((completion) => batch.delete(completion.ref));
    await batch.commit();
  }
  await deleteDoc(habitRef);
}

export function getHabitErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
      return 'You don’t have permission to access these habits. Sign in again and retry.';
    }
    if (
      error.code === 'unavailable' ||
      error.code === 'deadline-exceeded' ||
      error.code === 'network-request-failed'
    ) {
      return 'Habits are temporarily unavailable. Check your connection and try again.';
    }
    if (error.code === 'not-found') return 'This habit no longer exists.';
  }
  return error instanceof Error
    ? error.message
    : 'Something went wrong while managing habits.';
}
