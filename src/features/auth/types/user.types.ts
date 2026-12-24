import type { Timestamp } from "firebase/firestore";

export type ThemePreference = "system" | "light" | "dark";

export interface UserPreferences {
  theme: ThemePreference;
  notificationsEnabled: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  preferences: UserPreferences;
}
