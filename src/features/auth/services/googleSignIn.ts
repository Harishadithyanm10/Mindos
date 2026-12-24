import { Platform } from 'react-native';
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/services/firebase/config';

/** Returns null when the person closes the Google sheet. */
export async function signInWithGoogleProvider(): Promise<User | null> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  if (Platform.OS === 'web') {
    try {
      return (await signInWithPopup(auth, provider)).user;
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(auth, provider);
        return null;
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      throw error;
    }
  }
  let GoogleSignin;
  try {
    // Loaded on demand: the native module is missing in Expo Go.
    GoogleSignin = require('@react-native-google-signin/google-signin').GoogleSignin;
  } catch {
    throw new Error('Google sign-in requires a native development build (not supported in Expo Go). Use email & password or run a dev build.');
  }
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) {
    throw new Error('Google sign-in is missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env.');
  }
  GoogleSignin.configure({ webClientId });
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();
  if (response.type === 'cancelled') return null;
  const credential = GoogleAuthProvider.credential(response.data.idToken);
  return (await signInWithCredential(auth, credential)).user;
}
