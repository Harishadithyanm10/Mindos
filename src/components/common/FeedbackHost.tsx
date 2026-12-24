import { Modal, Pressable, View } from 'react-native';
import { CheckCircle2, AlertCircle, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { useFeedbackStore } from '@/stores/feedbackStore';
import { elevation } from '@/theme/elevation';
import { useThemeColors } from '@/theme/useThemeColors';

function ConfirmDialog() {
  const { colors } = useThemeColors();
  const confirm = useFeedbackStore((state) => state.confirm);
  const isConfirming = useFeedbackStore((state) => state.isConfirming);
  const cancelConfirm = useFeedbackStore((state) => state.cancelConfirm);
  const runConfirm = useFeedbackStore((state) => state.runConfirm);

  return (
    <Modal
      visible={confirm !== null}
      transparent
      animationType="fade"
      onRequestClose={cancelConfirm}
      statusBarTranslucent
    >
      <View
        accessibilityViewIsModal
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: colors.overlay }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          onPress={cancelConfirm}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
        {confirm ? (
          <View
            accessibilityRole="alert"
            className="w-full max-w-sm rounded-xl border p-5"
            style={[
              { backgroundColor: colors.surface, borderColor: colors.border },
              elevation.floating,
            ]}
          >
            <AppText className="text-lg font-semibold">{confirm.title}</AppText>
            <AppText tone="secondary" className="mt-2 text-sm leading-5">
              {confirm.message}
            </AppText>
            <View className="mt-5 flex-row justify-end gap-2">
              <AppButton
                title={confirm.cancelLabel ?? 'Cancel'}
                variant="outline"
                disabled={isConfirming}
                onPress={cancelConfirm}
              />
              <AppButton
                title={confirm.confirmLabel}
                variant={confirm.destructive ? 'danger' : 'primary'}
                loading={isConfirming}
                onPress={() => void runConfirm()}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function ToastView() {
  const { colors } = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useFeedbackStore((state) => state.toast);
  const dismissToast = useFeedbackStore((state) => state.dismissToast);

  if (!toast) return null;
  const isError = toast.tone === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: insets.bottom + 76,
        alignItems: 'center',
      }}
    >
      <View
        accessibilityRole={isError ? 'alert' : undefined}
        accessibilityLiveRegion={isError ? 'assertive' : 'polite'}
        className="w-full max-w-md flex-row items-center gap-3 rounded-lg border px-4 py-3"
        style={[
          { backgroundColor: colors.elevated, borderColor: colors.borderStrong },
          elevation.floating,
        ]}
      >
        <Icon size={18} color={isError ? colors.danger : colors.success} />
        <AppText className="min-w-0 flex-1 text-sm">{toast.message}</AppText>
        <Pressable
          onPress={() => dismissToast(toast.id)}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          hitSlop={12}
        >
          <X size={16} color={colors.muted} />
        </Pressable>
      </View>
    </View>
  );
}

/** Mounted once at the app root; renders the confirmation dialog and toasts. */
export function FeedbackHost() {
  return (
    <>
      <ToastView />
      <ConfirmDialog />
    </>
  );
}
