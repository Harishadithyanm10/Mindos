import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, X } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { useAuthStore } from '@/stores/authStore';
import { useThemeColors } from '@/theme/useThemeColors';

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
}

export function DeleteAccountModal({
  visible,
  onClose,
}: DeleteAccountModalProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {visible ? (
        <DeleteAccountForm
          key="delete-account"
          onClose={onClose}
          bottomInset={insets.bottom}
        />
      ) : null}
    </Modal>
  );
}

function DeleteAccountForm({
  onClose,
  bottomInset,
}: Omit<DeleteAccountModalProps, 'visible'> & { bottomInset: number }) {
  const { colors } = useThemeColors();
  const deleteAccount = useAuthStore((state) => state.deleteAccount);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const error = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const confirmDeletion = async () => {
    if (!password || confirmation !== 'DELETE' || isSubmitting) return;
    const deleted = await deleteAccount(password);
    if (deleted) onClose();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-end"
      style={{ backgroundColor: colors.overlay }}
    >
      <Pressable
        onPress={onClose}
        accessibilityLabel="Dismiss account deletion"
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
      />
      <SafeAreaView
        edges={['bottom']}
        className="overflow-hidden rounded-t-xl"
        style={{
          maxHeight: '90%',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          paddingBottom: Math.max(bottomInset, 12),
        }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 22, paddingBottom: 20 }}
        >
          <View className="mb-5 flex-row items-start justify-between">
            <View
              className="h-12 w-12 items-center justify-center rounded-lg"
              style={{ backgroundColor: colors.dangerSoft }}
            >
              <AlertTriangle color={colors.danger} size={22} />
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close account deletion"
              className="h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: colors.surfaceSecondary }}
            >
              <X color={colors.textSecondary} size={17} />
            </Pressable>
          </View>

          <AppText className="text-2xl font-bold tracking-tight">
            Delete your account?
          </AppText>
          <AppText tone="muted" className="mt-2 text-sm leading-6">
            This permanently deletes your profile, tasks, calendar events,
            habits and history, notes, focus sessions, and career applications.
            You’ll need your password to reauthenticate.
          </AppText>

          <AppText
            tone="muted"
            className="mb-2 mt-5 text-xs font-semibold"
          >
            Password
          </AppText>
          <TextInput
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              clearError();
            }}
            placeholder="Current password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            autoCapitalize="none"
            accessibilityLabel="Current password for account deletion"
            style={{
              color: colors.text,
              backgroundColor: colors.background,
              borderColor: colors.border,
            }}
            className="h-12 rounded-lg border px-4 text-sm"
          />

          <AppText
            tone="muted"
            className="mb-2 mt-4 text-xs font-semibold"
          >
            Type DELETE to confirm
          </AppText>
          <TextInput
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder="DELETE"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            accessibilityLabel="Type DELETE to confirm account deletion"
            style={{
              color: colors.text,
              backgroundColor: colors.background,
              borderColor: colors.border,
            }}
            className="h-12 rounded-lg border px-4 text-sm"
          />

          {error ? (
            <AppText
              tone="danger"
              accessibilityRole="alert"
              className="mt-3 text-xs leading-5"
            >
              {error}
            </AppText>
          ) : null}

          <Pressable
            onPress={() => void confirmDeletion()}
            disabled={!password || confirmation !== 'DELETE' || isSubmitting}
            accessibilityRole="button"
            className="mt-5 h-12 w-full flex-row items-center justify-center gap-2 rounded-xl px-3"
            style={{
              backgroundColor: colors.danger,
              alignSelf: 'stretch',
              opacity: !password || confirmation !== 'DELETE' || isSubmitting ? 0.55 : 1,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : null}
            <AppText
              numberOfLines={1}
              style={{ color: colors.onPrimary, flexShrink: 1 }}
              className="font-semibold"
            >
              Permanently delete account
            </AppText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
