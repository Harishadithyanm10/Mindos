import { deleteUserData } from './userDataService';
import { getFirebaseAuth } from '@/services/firebase/auth';
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
} from 'firebase/auth';

export async function deleteCurrentAccount(password: string): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user || !user.email) {
    throw new Error('Sign in with email and password before deleting your account.');
  }
  if (!password) throw new Error('Enter your password to confirm account deletion.');

  await reauthenticateWithCredential(
    user,
    EmailAuthProvider.credential(user.email, password),
  );
  await deleteUserData(user.uid);
  await deleteUser(user);
}
