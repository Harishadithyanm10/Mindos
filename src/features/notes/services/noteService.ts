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
import type { Note, NoteInput } from '@/features/notes/types/note.types';
import { getFirestoreInstance } from '@/services/firebase/firestore';

type NoteDocument = Record<string, unknown>;

function isRecord(value: unknown): value is NoteDocument {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function timestampToIso(value: unknown, field: string): string {
  if (!(value instanceof Timestamp)) {
    throw new Error(`Note data is invalid: ${field} must be a Firestore timestamp.`);
  }
  return value.toDate().toISOString();
}

function normalizeInput(input: NoteInput): NoteInput {
  const title = input.title.trim() || 'Untitled note';
  const content = input.content;
  const category = input.category.trim() || 'General';

  if (title.length > 160) {
    throw new Error('Note titles can’t exceed 160 characters.');
  }
  if (content.length > 20000) {
    throw new Error('Note content can’t exceed 20,000 characters.');
  }
  if (category.length > 60) {
    throw new Error('Note categories can’t exceed 60 characters.');
  }

  return { title, content, category };
}

function notesCollection(uid: string) {
  if (!uid.trim()) throw new Error('Sign in before managing notes.');
  return collection(getFirestoreInstance(), 'users', uid, 'notes');
}

function parseNote(uid: string, id: string, value: unknown): Note {
  if (!isRecord(value)) {
    throw new Error('A note in Firestore has an invalid document shape.');
  }
  if (
    value.id !== id ||
    typeof value.title !== 'string' ||
    !value.title.trim() ||
    typeof value.content !== 'string' ||
    typeof value.category !== 'string' ||
    typeof value.isPinned !== 'boolean'
  ) {
    throw new Error('A note in Firestore has invalid field values.');
  }

  return {
    id,
    userId: uid,
    title: value.title,
    content: value.content,
    category: value.category,
    isPinned: value.isPinned,
    createdAt: timestampToIso(value.createdAt, 'createdAt'),
    updatedAt: timestampToIso(value.updatedAt, 'updatedAt'),
  };
}

export function subscribeToUserNotes(
  uid: string,
  onNotes: (notes: Note[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const notesQuery = query(notesCollection(uid), orderBy('updatedAt', 'desc'));

  return onSnapshot(
    notesQuery,
    { includeMetadataChanges: false },
    (snapshot) => {
      try {
        onNotes(
          snapshot.docs.map((note) =>
            parseNote(uid, note.id, note.data({ serverTimestamps: 'estimate' })),
          ),
        );
      } catch (error) {
        onError(error);
      }
    },
    onError,
  );
}

export async function createUserNote(
  uid: string,
  input: NoteInput,
): Promise<string> {
  const note = normalizeInput(input);
  const noteRef = doc(notesCollection(uid));
  await setDoc(noteRef, {
    id: noteRef.id,
    ...note,
    isPinned: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return noteRef.id;
}

export async function updateUserNote(
  uid: string,
  noteId: string,
  input: NoteInput,
): Promise<void> {
  if (!noteId.trim()) throw new Error('A note ID is required.');
  const note = normalizeInput(input);
  await updateDoc(doc(notesCollection(uid), noteId), {
    ...note,
    updatedAt: serverTimestamp(),
  });
}

export async function setUserNotePinned(
  uid: string,
  noteId: string,
  isPinned: boolean,
): Promise<void> {
  if (!noteId.trim()) throw new Error('A note ID is required.');
  await updateDoc(doc(notesCollection(uid), noteId), {
    isPinned,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteUserNote(uid: string, noteId: string): Promise<void> {
  if (!noteId.trim()) throw new Error('A note ID is required.');
  await deleteDoc(doc(notesCollection(uid), noteId));
}

export function getNoteErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
      return 'You don’t have permission to access these notes. Sign in again and retry.';
    }
    if (
      error.code === 'unavailable' ||
      error.code === 'deadline-exceeded' ||
      error.code === 'network-request-failed'
    ) {
      return 'Notes are temporarily unavailable. Check your connection and try again.';
    }
    if (error.code === 'not-found') return 'This note no longer exists.';
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong while managing notes.';
}
