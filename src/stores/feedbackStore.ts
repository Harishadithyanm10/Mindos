import { Alert, Platform } from 'react-native';
import { create } from 'zustand';

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Destructive requests use the danger button style. */
  destructive?: boolean;
  /** Return false to signal failure (the owning store reports the error). */
  onConfirm: () => Promise<boolean | void> | boolean | void;
  /** Shown as a toast when onConfirm resolves without returning false. */
  successMessage?: string;
  /**
   * Use the system alert on iOS/Android. Set this when the request is made
   * from inside another modal, where a second custom modal can fail to show.
   * Web always uses the in-app dialog.
   */
  preferNative?: boolean;
}

export interface Toast {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

interface FeedbackState {
  confirm: ConfirmRequest | null;
  isConfirming: boolean;
  toast: Toast | null;
  requestConfirm: (request: ConfirmRequest) => void;
  cancelConfirm: () => void;
  runConfirm: () => Promise<void>;
  showToast: (tone: Toast['tone'], message: string) => void;
  dismissToast: (id?: number) => void;
}

let toastCounter = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useFeedbackStore = create<FeedbackState>((set, get) => ({
  confirm: null,
  isConfirming: false,
  toast: null,

  requestConfirm: (request) => set({ confirm: request, isConfirming: false }),

  cancelConfirm: () => {
    if (get().isConfirming) return;
    set({ confirm: null });
  },

  runConfirm: async () => {
    const { confirm, isConfirming } = get();
    if (!confirm || isConfirming) return;
    set({ isConfirming: true });
    let succeeded = true;
    try {
      const result = await confirm.onConfirm();
      succeeded = result !== false;
    } catch {
      succeeded = false;
    }
    set({ confirm: null, isConfirming: false });
    if (succeeded && confirm.successMessage) {
      get().showToast('success', confirm.successMessage);
    } else if (!succeeded) {
      get().showToast('error', "That didn't go through. Try again.");
    }
  },

  showToast: (tone, message) => {
    if (toastTimer) clearTimeout(toastTimer);
    toastCounter += 1;
    const id = toastCounter;
    set({ toast: { id, tone, message } });
    toastTimer = setTimeout(() => get().dismissToast(id), 4500);
  },

  dismissToast: (id) => {
    const current = get().toast;
    if (!current || (id !== undefined && current.id !== id)) return;
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: null });
  },
}));

/** Opens the app-wide confirmation dialog. */
export function confirmAction(request: ConfirmRequest) {
  if (request.preferNative && Platform.OS !== 'web') {
    Alert.alert(request.title, request.message, [
      { text: request.cancelLabel ?? 'Cancel', style: 'cancel' },
      {
        text: request.confirmLabel,
        style: request.destructive ? 'destructive' : 'default',
        onPress: () => {
          void (async () => {
            let succeeded = true;
            try {
              succeeded = (await request.onConfirm()) !== false;
            } catch {
              succeeded = false;
            }
            if (succeeded && request.successMessage) {
              showToast('success', request.successMessage);
            } else if (!succeeded) {
              showToast('error', "That didn't go through. Try again.");
            }
          })();
        },
      },
    ]);
    return;
  }
  useFeedbackStore.getState().requestConfirm(request);
}

/** Shows a short, self-dismissing status message. */
export function showToast(tone: Toast['tone'], message: string) {
  useFeedbackStore.getState().showToast(tone, message);
}
