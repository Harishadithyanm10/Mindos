import { FirebaseError } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type {
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskStatus,
  UpdateTaskInput,
} from '@/features/tasks/types/task.types';
import { getFirestoreInstance } from '@/services/firebase/firestore';

type TaskDocument = Record<string, unknown>;

const priorities: TaskPriority[] = ['low', 'medium', 'high'];
const statuses: TaskStatus[] = ['pending', 'completed'];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function isRecord(value: unknown): value is TaskDocument {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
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

function toIsoString(value: unknown, field: string): string {
  if (!(value instanceof Timestamp)) {
    throw new Error(`Task data is invalid: ${field} must be a Firestore timestamp.`);
  }
  return value.toDate().toISOString();
}

function toNullableIsoString(value: unknown, field: string): string | undefined {
  if (value === null) return undefined;
  return toIsoString(value, field);
}

function parseTask(id: string, value: unknown): Task {
  if (!isRecord(value)) {
    throw new Error('A task in Firestore has an invalid document shape.');
  }

  if (
    value.id !== id ||
    typeof value.title !== 'string' ||
    value.title.trim().length === 0 ||
    typeof value.description !== 'string' ||
    typeof value.category !== 'string' ||
    !priorities.includes(value.priority as TaskPriority) ||
    !statuses.includes(value.status as TaskStatus) ||
    !isNullableString(value.dueDate) ||
    !isNullableString(value.dueTime) ||
    typeof value.reminder !== 'boolean' ||
    !(value.completedAt === null || value.completedAt instanceof Timestamp)
  ) {
    throw new Error('A task in Firestore has invalid field values.');
  }

  const completedAt = toNullableIsoString(value.completedAt, 'completedAt');
  return {
    id,
    title: value.title,
    description: value.description,
    priority: value.priority as TaskPriority,
    category: value.category,
    status: value.status as TaskStatus,
    ...(value.dueDate ? { dueDate: value.dueDate } : {}),
    ...(value.dueTime ? { dueTime: value.dueTime } : {}),
    reminder: value.reminder,
    createdAt: toIsoString(value.createdAt, 'createdAt'),
    updatedAt: toIsoString(value.updatedAt, 'updatedAt'),
    ...(completedAt ? { completedAt } : {}),
  };
}

function validateCreateInput(input: CreateTaskInput): Required<
  Pick<Task, 'title' | 'description' | 'priority' | 'category' | 'status' | 'reminder'>
> & {
  dueDate: string | null;
  dueTime: string | null;
} {
  const title = input.title.trim();
  const description = input.description?.trim() ?? '';
  const category = input.category?.trim() || 'Personal';
  const priority = input.priority ?? 'medium';
  const status = input.status ?? 'pending';
  const dueDate = input.dueDate || null;
  const dueTime = input.dueTime || null;
  const reminder = input.reminder ?? false;

  if (!title || title.length > 160) {
    throw new Error('Task titles must be between 1 and 160 characters.');
  }
  if (description.length > 3000) {
    throw new Error('Task descriptions can’t exceed 3,000 characters.');
  }
  if (category.length > 80) {
    throw new Error('Task categories can’t exceed 80 characters.');
  }
  if (!priorities.includes(priority)) {
    throw new Error('Choose a valid task priority.');
  }
  if (!statuses.includes(status)) {
    throw new Error('Choose a valid task status.');
  }
  if (dueDate && !isValidDate(dueDate)) {
    throw new Error('Enter a valid due date in YYYY-MM-DD format.');
  }
  if (dueTime && !timePattern.test(dueTime)) {
    throw new Error('Enter a valid due time in 24-hour HH:MM format.');
  }
  if (dueTime && !dueDate) {
    throw new Error('Choose a due date before adding a due time.');
  }
  if (reminder && !dueDate) {
    throw new Error('Choose a due date before setting a reminder.');
  }

  return { title, description, category, priority, status, dueDate, dueTime, reminder };
}

function userTasksCollection(uid: string) {
  if (!uid.trim()) throw new Error('Sign in before managing tasks.');
  return collection(getFirestoreInstance(), 'users', uid, 'tasks');
}

export function subscribeToUserTasks(
  uid: string,
  onTasks: (tasks: Task[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const tasksQuery = query(
    userTasksCollection(uid),
    orderBy('createdAt', 'desc'),
  );

  return onSnapshot(
    tasksQuery,
    { includeMetadataChanges: false },
    (snapshot) => {
      try {
        onTasks(
          snapshot.docs.map((taskSnapshot) =>
            parseTask(
              taskSnapshot.id,
              taskSnapshot.data({ serverTimestamps: 'estimate' }),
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

export async function createUserTask(
  uid: string,
  input: CreateTaskInput,
): Promise<string> {
  const task = validateCreateInput(input);
  const taskRef = doc(userTasksCollection(uid));
  await setDoc(taskRef, {
    id: taskRef.id,
    ...task,
    dueDate: task.dueDate,
    dueTime: task.dueTime,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    completedAt: task.status === 'completed' ? serverTimestamp() : null,
  });
  return taskRef.id;
}

export async function updateUserTask(
  uid: string,
  taskId: string,
  updates: UpdateTaskInput,
): Promise<void> {
  if (!taskId.trim()) throw new Error('A task ID is required.');

  const fields: Record<string, unknown> = {};
  if ('title' in updates) {
    const title = updates.title?.trim() ?? '';
    if (!title || title.length > 160) {
      throw new Error('Task titles must be between 1 and 160 characters.');
    }
    fields.title = title;
  }
  if ('description' in updates) {
    const description = updates.description?.trim() ?? '';
    if (description.length > 3000) {
      throw new Error('Task descriptions can’t exceed 3,000 characters.');
    }
    fields.description = description;
  }
  if ('priority' in updates) {
    if (!updates.priority || !priorities.includes(updates.priority)) {
      throw new Error('Choose a valid task priority.');
    }
    fields.priority = updates.priority;
  }
  if ('category' in updates) {
    const category = updates.category?.trim() ?? '';
    if (!category || category.length > 80) {
      throw new Error('Choose a category up to 80 characters long.');
    }
    fields.category = category;
  }
  if ('dueDate' in updates) {
    const dueDate = updates.dueDate || null;
    if (dueDate && !isValidDate(dueDate)) {
      throw new Error('Enter a valid due date in YYYY-MM-DD format.');
    }
    fields.dueDate = dueDate;
  }
  if ('dueTime' in updates) {
    const dueTime = updates.dueTime || null;
    if (dueTime && !timePattern.test(dueTime)) {
      throw new Error('Enter a valid due time in 24-hour HH:MM format.');
    }
    fields.dueTime = dueTime;
  }
  if ('reminder' in updates) fields.reminder = updates.reminder ?? false;
  if ('status' in updates) {
    if (!updates.status || !statuses.includes(updates.status)) {
      throw new Error('Choose a valid task status.');
    }
    fields.status = updates.status;
  }
  if (Object.keys(fields).length === 0) {
    throw new Error('Choose at least one task field to update.');
  }

  const taskRef = doc(userTasksCollection(uid), taskId);
  if ('status' in updates) {
    await runTransaction(getFirestoreInstance(), async (transaction) => {
      const snapshot = await transaction.get(taskRef);
      if (!snapshot.exists()) {
        throw new Error('This task no longer exists.');
      }

      const currentStatus = snapshot.data().status;
      if (!statuses.includes(currentStatus as TaskStatus)) {
        throw new Error('The task has an invalid status and cannot be updated.');
      }

      const statusFields =
        currentStatus === updates.status
          ? {}
          : {
              completedAt:
                updates.status === 'completed' ? serverTimestamp() : null,
            };

      transaction.update(taskRef, {
        ...fields,
        ...statusFields,
        updatedAt: serverTimestamp(),
      });
    });
    return;
  }

  fields.updatedAt = serverTimestamp();
  await updateDoc(taskRef, fields);
}

export async function deleteUserTask(
  uid: string,
  taskId: string,
): Promise<void> {
  if (!taskId.trim()) throw new Error('A task ID is required.');
  await deleteDoc(doc(userTasksCollection(uid), taskId));
}

export function getTaskErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
      return 'You don’t have permission to access these tasks. Sign in again and retry.';
    }
    if (
      error.code === 'unavailable' ||
      error.code === 'deadline-exceeded' ||
      error.code === 'network-request-failed'
    ) {
      return 'Tasks are temporarily unavailable. Check your connection and try again.';
    }
    if (error.code === 'not-found') {
      return 'This task no longer exists.';
    }
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong while managing tasks.';
}
