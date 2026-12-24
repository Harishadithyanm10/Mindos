import { create } from 'zustand';
import {
  getReminderPermissionStatus,
  requestReminderPermission,
} from '@/services/notifications';

type PermissionStatus = 'granted' | 'denied' | 'undetermined';

interface NotificationState {
  permissionStatus: PermissionStatus;
  isRequestingPermission: boolean;
  error: string | null;
  refreshPermission: () => Promise<void>;
  requestPermission: () => Promise<boolean>;
  setError: (error: string | null) => void;
  clearError: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  permissionStatus: 'undetermined',
  isRequestingPermission: false,
  error: null,

  refreshPermission: async () => {
    try {
      const permissionStatus = await getReminderPermissionStatus();
      set({ permissionStatus });
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Could not check notification permissions.',
      });
    }
  },

  requestPermission: async () => {
    set({ isRequestingPermission: true, error: null });
    try {
      const granted = await requestReminderPermission();
      const permissionStatus = granted ? 'granted' : 'denied';
      set({
        permissionStatus,
        ...(granted
          ? {}
          : { error: 'Allow notifications in your device settings to enable reminders.' }),
      });
      return granted;
    } catch (error) {
      set({
        error:
          error instanceof Error
            ? error.message
            : 'Could not request notification permission.',
      });
      return false;
    } finally {
      set({ isRequestingPermission: false });
    }
  },

  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
}));
