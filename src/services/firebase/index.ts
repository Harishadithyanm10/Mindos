export { getFirebaseApp } from "./config";
export {
  createAccountWithEmail,
  observeFirebaseAuthState,
  requestPasswordReset,
  setFirebaseDisplayName,
  signInWithEmail,
  signOutCurrentUser,
  getFirebaseAuth,
} from "./auth";
export {
  ensureUserProfile,
  getFirestoreInstance,
  updateUserDisplayName,
} from "./firestore";
