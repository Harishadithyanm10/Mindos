import { FirebaseError } from "firebase/app";

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/email-already-in-use":
        return "An account already exists for this email.";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "The email or password is incorrect.";
      case "auth/weak-password":
        return "Choose a stronger password with at least 6 characters.";
      case "auth/too-many-requests":
        return "Too many attempts. Please wait a moment and try again.";
      case "auth/network-request-failed":
        return "A network error occurred. Check your connection and try again.";
      case "auth/timeout":
        return "The request took too long. Check your connection and try again.";
      case "auth/requires-recent-login":
        return "Sign in again before deleting your account.";
      case "auth/operation-not-allowed":
        return "Email and password sign-in is not enabled in Firebase Authentication.";
      case "auth/invalid-api-key":
        return "The Firebase API key is invalid. Check your local Firebase configuration.";
      case "permission-denied":
        return "Firebase denied access to your profile. Check the deployed Firestore rules.";
      case "unavailable":
      case "deadline-exceeded":
        return "Firebase is temporarily unavailable. Check your connection and try again.";
      default:
        return "Authentication could not be completed. Please try again.";
    }
  }

  if (error instanceof Error && error.message.startsWith("Firebase is not configured.")) {
    return error.message;
  }

  if (error instanceof Error && error.message.startsWith("The user profile")) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}
