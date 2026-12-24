import {
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { getFirebaseApp } from "./config";
import type { UserPreferences, UserProfile } from "@/features/auth/types/user.types";

let firestoreInstance: ReturnType<typeof getFirestore> | undefined;

export function getFirestoreInstance() {
  if (!firestoreInstance) {
    firestoreInstance = getFirestore(getFirebaseApp());
  }

  return firestoreInstance;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isUserPreferences(value: unknown): value is UserPreferences {
  if (!isRecord(value)) {
    return false;
  }

  return (
    (value.theme === "system" || value.theme === "light" || value.theme === "dark") &&
    typeof value.notificationsEnabled === "boolean"
  );
}

function isTimestamp(value: unknown): value is Timestamp {
  return value instanceof Timestamp;
}

function parseUserProfile(data: unknown): UserProfile {
  if (!isRecord(data)) {
    throw new Error("The user profile in Firestore has an invalid shape.");
  }

  if (
    typeof data.uid !== "string" ||
    !isNullableString(data.displayName) ||
    !isNullableString(data.email) ||
    !isNullableString(data.photoURL) ||
    !isTimestamp(data.createdAt) ||
    !isTimestamp(data.updatedAt) ||
    !isUserPreferences(data.preferences)
  ) {
    throw new Error("The user profile in Firestore has an invalid shape.");
  }

  return {
    uid: data.uid,
    displayName: data.displayName,
    email: data.email,
    photoURL: data.photoURL,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    preferences: data.preferences,
  };
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snapshot = await getDoc(doc(getFirestoreInstance(), "users", uid));
  return snapshot.exists() ? parseUserProfile(snapshot.data()) : null;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const database = getFirestoreInstance();
  const profileRef = doc(database, "users", user.uid);

  await runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(profileRef);
    if (snapshot.exists()) {
      if (snapshot.data().uid !== user.uid) {
        throw new Error("The Firestore profile does not match the signed-in user.");
      }
      return;
    }

    transaction.set(profileRef, {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      preferences: {
        theme: "system",
        notificationsEnabled: false,
      } satisfies UserPreferences,
    });
  });

  const profile = await getUserProfile(user.uid);
  if (!profile) {
    throw new Error("The user profile could not be created in Firestore.");
  }

  return profile;
}

export async function updateUserDisplayName(
  uid: string,
  displayName: string,
): Promise<UserProfile> {
  return updateUserProfile(uid, { displayName });
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; photoURL?: string | null },
): Promise<UserProfile> {
  const normalizedName = updates.displayName.trim();
  if (!normalizedName || normalizedName.length > 80) {
    throw new Error("Your display name must be between 1 and 80 characters.");
  }
  const photoURL = updates.photoURL?.trim() || null;
  if (
    photoURL &&
    (photoURL.length > 2048 || !/^https:\/\/\S+$/i.test(photoURL))
  ) {
    throw new Error("Profile photo must be a valid HTTPS image URL.");
  }

  const profileRef = doc(getFirestoreInstance(), "users", uid);
  await updateDoc(profileRef, {
    displayName: normalizedName,
    ...(updates.photoURL !== undefined ? { photoURL } : {}),
    updatedAt: serverTimestamp(),
  });

  const profile = await getUserProfile(uid);
  if (!profile) {
    throw new Error("The user profile could not be loaded after updating it.");
  }

  return profile;
}
