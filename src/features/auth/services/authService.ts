import type { User } from "firebase/auth";
import {
  createAccountWithEmail,
  getFirebaseAuth,
  observeFirebaseAuthState,
  requestPasswordReset,
  setFirebaseDisplayName,
  setFirebaseProfile,
  signInWithEmail,
  signOutCurrentUser,
} from "@/services/firebase/auth";
import {
  ensureUserProfile,
  updateUserDisplayName,
  updateUserProfile as saveUserProfile,
} from "@/services/firebase/firestore";
import { deleteCurrentAccount } from "./accountDeletionService";
import type { UserProfile } from "../types/user.types";
import { withTimeout } from "@/utils/withTimeout";

const PROFILE_LOAD_TIMEOUT_MS = 25_000;

export async function logIn(
  email: string,
  password: string,
): Promise<UserProfile> {
  const user = await signInWithEmail(email, password);
  return ensureUserProfile(user);
}

export async function register(
  displayName: string,
  email: string,
  password: string,
): Promise<UserProfile> {
  const normalizedName = displayName.trim();
  if (!normalizedName) {
    throw new Error("Enter your name to create an account.");
  }

  const user = await createAccountWithEmail(email, password);
  await ensureUserProfile(user);
  const profile = await updateUserDisplayName(user.uid, normalizedName);

  // The MindOS profile is the app's source of truth. A provider profile sync
  // failure should not turn a successfully created account into a failed flow.
  try {
    await setFirebaseDisplayName(user, normalizedName);
  } catch {
    // The user can still sign in; the app profile has already been saved.
  }

  return profile;
}

export async function logOut(): Promise<void> {
  await signOutCurrentUser();
}

export async function sendPasswordReset(email: string): Promise<void> {
  await requestPasswordReset(email);
}

export async function deleteAccount(password: string): Promise<void> {
  await deleteCurrentAccount(password);
}

export async function updateProfile(
  uid: string,
  profile: { displayName: string; photoURL: string | null },
): Promise<UserProfile> {
  const currentUser = getFirebaseAuth().currentUser;
  if (!currentUser || currentUser.uid !== uid) {
    throw new Error('Sign in again before updating your profile.');
  }

  const updatedProfile = await saveUserProfile(uid, profile);
  try {
    await setFirebaseProfile(currentUser, {
      displayName: updatedProfile.displayName ?? '',
      photoURL: updatedProfile.photoURL,
    });
  } catch {
    throw new Error(
      'Your MindOS profile was saved, but Firebase could not sync your account name. Save again to retry.',
    );
  }
  return updatedProfile;
}

export function subscribeToAuthChanges(
  onUser: (user: UserProfile | null) => void,
  onError: (error: Error) => void,
): () => void {
  let active = true;
  let revision = 0;

  const unsubscribe = observeFirebaseAuthState(
    (user: User | null) => {
      const currentRevision = ++revision;
      if (!user) {
        onUser(null);
        return;
      }

      void withTimeout(
        Promise.resolve().then(() => ensureUserProfile(user)),
        PROFILE_LOAD_TIMEOUT_MS,
        "Loading your profile timed out. Check your connection and try again.",
      ).then(
        (profile) => {
          if (active && currentRevision === revision) {
            onUser(profile);
          }
        },
        (error: unknown) => {
          if (active && currentRevision === revision) {
            onError(error instanceof Error ? error : new Error("Unable to load your profile."));
          }
        },
      );
    },
    (error) => {
      if (active) {
        onError(error);
      }
    },
  );

  return () => {
    active = false;
    revision += 1;
    unsubscribe();
  };
}
