import { create } from "zustand";
import type { UserProfile } from "@/features/auth/types/user.types";
import {
  logIn,
  logOut,
  register,
  deleteAccount as deleteFirebaseAccount,
  sendPasswordReset,
  subscribeToAuthChanges,
  updateProfile as updateFirebaseProfile,
} from "@/features/auth/services/authService";
import { getAuthErrorMessage } from "@/features/auth/utils/authErrors";
import { withTimeout } from "@/utils/withTimeout";

const AUTH_REQUEST_TIMEOUT_MS = 25_000;

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSubmitting: boolean;
  initializationError: string | null;
  error: string | null;
  initializeAuth: () => () => void;
  login: (email: string, password: string) => Promise<boolean>;
  register: (
    displayName: string,
    email: string,
    password: string,
  ) => Promise<boolean>;
  logout: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  updateProfile: (displayName: string, photoURL: string | null) => Promise<boolean>;
  deleteAccount: (password: string) => Promise<boolean>;
  clearError: () => void;
  retryInitialization: () => void;
}

let unsubscribeAuth: (() => void) | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  isSubmitting: false,
  initializationError: null,
  error: null,

  initializeAuth: () => {
    if (unsubscribeAuth) {
      return () => undefined;
    }

    set({ isLoading: true, initializationError: null, error: null });
    try {
      unsubscribeAuth = subscribeToAuthChanges(
        (user) => {
          set({
            user,
            isAuthenticated: user !== null,
            isLoading: false,
            error: null,
          });
        },
        (error) => {
          const message = getAuthErrorMessage(error);
          set((state) => ({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            ...(state.isLoading
              ? { initializationError: message }
              : { error: message }),
          }));
        },
      );
    } catch (error) {
      set({
        isLoading: false,
        initializationError: getAuthErrorMessage(error),
      });
    }

    return () => {
      unsubscribeAuth?.();
      unsubscribeAuth = null;
    };
  },

  retryInitialization: () => {
    unsubscribeAuth?.();
    unsubscribeAuth = null;
    set({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      initializationError: null,
      error: null,
    });
    get().initializeAuth();
  },

  login: async (email, password) => {
    set({ isSubmitting: true, error: null });
    try {
      const user = await withTimeout(
        logIn(email, password),
        AUTH_REQUEST_TIMEOUT_MS,
        "Sign-in timed out. Check your connection and try again.",
      );
      set({ user, isAuthenticated: true, error: null });
      return true;
    } catch (error) {
      set({ error: getAuthErrorMessage(error) });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  register: async (displayName, email, password) => {
    set({ isSubmitting: true, error: null });
    try {
      const user = await withTimeout(
        register(displayName, email, password),
        AUTH_REQUEST_TIMEOUT_MS,
        "Account creation timed out. If the account may have been created, try logging in before registering again.",
      );
      set({ user, isAuthenticated: true, error: null });
      return true;
    } catch (error) {
      set({ error: getAuthErrorMessage(error) });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  logout: async () => {
    set({ isSubmitting: true, error: null });
    try {
      await withTimeout(
        logOut(),
        AUTH_REQUEST_TIMEOUT_MS,
        "Signing out timed out. Check your connection and try again.",
      );
      set({ user: null, isAuthenticated: false, error: null });
      return true;
    } catch (error) {
      set({ error: getAuthErrorMessage(error) });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  resetPassword: async (email) => {
    set({ isSubmitting: true, error: null });
    try {
      await withTimeout(
        sendPasswordReset(email),
        AUTH_REQUEST_TIMEOUT_MS,
        "Sending the reset link timed out. Check your connection and try again.",
      );
      return true;
    } catch (error) {
      set({ error: getAuthErrorMessage(error) });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  updateProfile: async (displayName, photoURL) => {
    const currentUser = useAuthStore.getState().user;
    if (!currentUser) {
      set({ error: "Sign in again before updating your profile." });
      return false;
    }

    set({ isSubmitting: true, error: null });
    try {
      const user = await withTimeout(
        updateFirebaseProfile(currentUser.uid, { displayName, photoURL }),
        AUTH_REQUEST_TIMEOUT_MS,
        "Saving your profile timed out. Check your connection and try again.",
      );
      set({ user, error: null });
      return true;
    } catch (error) {
      set({ error: getAuthErrorMessage(error) });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  deleteAccount: async (password) => {
    set({ isSubmitting: true, error: null });
    try {
      await withTimeout(
        deleteFirebaseAccount(password),
        AUTH_REQUEST_TIMEOUT_MS,
        "Account deletion timed out. Check your connection and try again.",
      );
      set({ user: null, isAuthenticated: false, error: null });
      return true;
    } catch (error) {
      set({ error: getAuthErrorMessage(error) });
      return false;
    } finally {
      set({ isSubmitting: false });
    }
  },

  clearError: () => set({ error: null }),
}));
