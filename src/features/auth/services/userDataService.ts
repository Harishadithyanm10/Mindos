import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  writeBatch,
} from 'firebase/firestore';
import { getFirestoreInstance } from '@/services/firebase/firestore';

const DELETE_BATCH_SIZE = 400;
const USER_COLLECTIONS = [
  'tasks',
  'events',
  'notes',
  'focusSessions',
  'applications',
] as const;

async function deleteCollectionDocuments(
  collectionRef: ReturnType<typeof collection>,
): Promise<void> {
  while (true) {
    const snapshot = await getDocs(
      query(collectionRef, limit(DELETE_BATCH_SIZE)),
    );
    if (snapshot.empty) return;

    const batch = writeBatch(getFirestoreInstance());
    snapshot.docs.forEach((item) => batch.delete(item.ref));
    await batch.commit();
  }
}

async function deleteHabitsAndCompletions(uid: string): Promise<void> {
  const database = getFirestoreInstance();
  const habitsRef = collection(database, 'users', uid, 'habits');

  while (true) {
    const habits = await getDocs(query(habitsRef, limit(100)));
    if (habits.empty) return;

    for (const habit of habits.docs) {
      await deleteCollectionDocuments(
        collection(database, 'users', uid, 'habits', habit.id, 'completions'),
      );
    }

    const batch = writeBatch(database);
    habits.docs.forEach((habit) => batch.delete(habit.ref));
    await batch.commit();
  }
}

export async function deleteUserData(uid: string): Promise<void> {
  if (!uid.trim()) throw new Error('A signed-in user is required for data cleanup.');
  const database = getFirestoreInstance();

  for (const name of USER_COLLECTIONS) {
    await deleteCollectionDocuments(
      collection(database, 'users', uid, name),
    );
  }
  await deleteHabitsAndCompletions(uid);
  await deleteDoc(doc(database, 'users', uid));
}
