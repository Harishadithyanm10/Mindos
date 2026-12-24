import {
  FirebaseError,
  FirebaseOptions,
  getApps,
  initializeApp,
} from "firebase/app";
import {
  Auth,
  getAuth,
  initializeAuth,
} from "firebase/auth";
import { Platform } from "react-native";
import { getNativeAuthPersistence } from "./nativeAuthPersistence";

function readFirebaseOptions(): FirebaseOptions {
  const options: FirebaseOptions = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  };

  const requiredValues = [
    ["EXPO_PUBLIC_FIREBASE_API_KEY", options.apiKey],
    ["EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN", options.authDomain],
    ["EXPO_PUBLIC_FIREBASE_PROJECT_ID", options.projectId],
    ["EXPO_PUBLIC_FIREBASE_APP_ID", options.appId],
  ] as const;
  const missingValues = requiredValues
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missingValues.length > 0) {
    throw new Error(
      `Firebase is not configured. Set ${missingValues.join(", ")} in your .env file.`,
    );
  }

  return options;
}

let firebaseApp: ReturnType<typeof initializeApp> | undefined;
let firebaseAuth: Auth | undefined;

export function getFirebaseApp() {
  if (firebaseApp) {
    return firebaseApp;
  }

  firebaseApp =
    getApps().find((app) => app.name === "[DEFAULT]") ??
    initializeApp(readFirebaseOptions());

  return firebaseApp;
}

export function getFirebaseAuth(): Auth {
  if (firebaseAuth) {
    return firebaseAuth;
  }

  const app = getFirebaseApp();
  if (Platform.OS === "web") {
    firebaseAuth = getAuth(app);
    return firebaseAuth;
  }

  try {
    firebaseAuth = initializeAuth(app, {
      persistence: getNativeAuthPersistence(),
    });
  } catch (error) {
    if (error instanceof FirebaseError && error.code === "auth/already-initialized") {
      firebaseAuth = getAuth(app);
    } else {
      throw error;
    }
  }

  return firebaseAuth;
}
