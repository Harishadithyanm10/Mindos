import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
  Unsubscribe,
} from "firebase/auth";
import { getFirebaseAuth } from "./config";

export { getFirebaseAuth };

export async function createAccountWithEmail(
  email: string,
  password: string,
): Promise<User> {
  const credential = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    email.trim().toLowerCase(),
    password,
  );
  return credential.user;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<User> {
  const credential = await signInWithEmailAndPassword(
    getFirebaseAuth(),
    email.trim().toLowerCase(),
    password,
  );
  return credential.user;
}

export async function signOutCurrentUser(): Promise<void> {
  await signOut(getFirebaseAuth());
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(getFirebaseAuth(), email.trim().toLowerCase());
}

export async function setFirebaseDisplayName(
  user: User,
  displayName: string,
): Promise<void> {
  await updateProfile(user, { displayName });
}

export async function setFirebaseProfile(
  user: User,
  profile: { displayName: string; photoURL: string | null },
): Promise<void> {
  await updateProfile(user, profile);
}

export function observeFirebaseAuthState(
  onUser: (user: User | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onAuthStateChanged(getFirebaseAuth(), onUser, onError);
}
