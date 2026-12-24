import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/common/Avatar';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { InlineMessage } from '@/components/ui/InlineMessage';
import { AuthTextField } from '@/features/auth/components/AuthTextField';
import { showToast } from '@/stores/feedbackStore';
import { useAuthStore } from '@/stores/authStore';
import { useThemeColors } from '@/theme/useThemeColors';

export default function AccountSettingsScreen() {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const profileError = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const { colors } = useThemeColors();

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL ?? '');
  const [nameError, setNameError] = useState<string | null>(null);

  const save = async () => {
    if (isSubmitting) return;
    if (displayName.trim().length < 2) {
      setNameError('Enter a name with at least 2 characters.');
      return;
    }
    setNameError(null);
    clearError();
    await updateProfile(displayName, photoURL.trim() || null);
    if (!useAuthStore.getState().error) showToast('success', 'Profile saved');
  };

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Account" subtitle={user?.email ?? undefined} showBack />
      <AppCard padding="lg">
        <View style={styles.avatarSection}>
          <View style={[styles.avatarRing, { borderColor: colors.primary }]}>
            <Avatar
              name={displayName || user?.email?.split('@')[0]}
              photoURL={photoURL.trim() || null}
              size={84}
            />
          </View>
        </View>

        <View className="gap-4">
          <AuthTextField
            label="Display name"
            value={displayName}
            onChangeText={(value) => {
              setDisplayName(value);
              setNameError(null);
              clearError();
            }}
            error={nameError}
            placeholder="Your name"
            autoCapitalize="words"
            editable={!isSubmitting}
          />
          <AuthTextField
            label="Profile photo URL"
            value={photoURL}
            onChangeText={(value) => {
              setPhotoURL(value);
              clearError();
            }}
            helperText="Optional. Paste an HTTPS link to an image."
            placeholder="https://"
            keyboardType="url"
            editable={!isSubmitting}
          />
          {profileError ? <InlineMessage message={profileError} /> : null}
          <AppButton
            title="Save changes"
            size="md"
            fullWidth
            loading={isSubmitting}
            disabled={!user}
            onPress={() => void save()}
          />
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  avatarSection: {
    alignItems: 'center',
    marginBottom: 18,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 48,
    borderWidth: 2,
  },
});
