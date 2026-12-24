import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const focusDurationOptions = [15, 25, 45, 60] as const;
export type FocusDuration = number;
export const reminderCategories = [
  'tasks',
  'habits',
  'calendar',
  'focus',
  'career',
] as const;
export type ReminderCategory = (typeof reminderCategories)[number];
export type ReminderPreferences = Record<ReminderCategory, boolean>;

export const defaultReminderPreferences: ReminderPreferences = {
  tasks: false,
  habits: false,
  calendar: false,
  focus: false,
  career: false,
};

interface SettingsState {
  focusDuration: FocusDuration;
  reminderPreferencesByUser: Record<string, ReminderPreferences>;
  setFocusDuration: (minutes: FocusDuration) => void;
  setReminderPreference: (
    uid: string,
    category: ReminderCategory,
    enabled: boolean,
  ) => void;
  getReminderPreferences: (uid: string) => ReminderPreferences;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      focusDuration: 25,
      reminderPreferencesByUser: {},
      setFocusDuration: (focusDuration) =>
        set({
          focusDuration: Math.max(1, Math.min(180, Math.round(focusDuration))),
        }),
      setReminderPreference: (uid, category, enabled) => {
        if (!uid.trim()) return;
        set((state) => {
          const current =
            state.reminderPreferencesByUser[uid] ?? defaultReminderPreferences;
          return {
            reminderPreferencesByUser: {
              ...state.reminderPreferencesByUser,
              [uid]: { ...current, [category]: enabled },
            },
          };
        });
      },
      getReminderPreferences: (uid) =>
        get().reminderPreferencesByUser[uid] ??
        defaultReminderPreferences,
    }),
    {
      name: 'mindos-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
