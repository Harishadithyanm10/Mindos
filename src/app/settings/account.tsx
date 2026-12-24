import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { Avatar } from '@/components/common/Avatar';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { InlineMessage } from '@/components/ui/InlineMessage';
import { AuthTextField } from '@/features/auth/components/AuthTextField';
import { uploadImageToCloudinary } from '@/services/cloudinary';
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
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const pickAndUploadImage = async () => {
    if (isUploading || isSubmitting) return;
    setUploadError(null);
    clearError();

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setUploadError('Allow photo library access to upload a profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    setIsUploading(true);
    try {
      const uploadedUrl = await uploadImageToCloudinary(
        asset.uri,
        asset.mimeType ?? 'image/jpeg',
      );
      setPhotoURL(uploadedUrl);
      showToast('success', 'Photo uploaded to Cloudinary');
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'Image upload failed.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  const save = async () => {
    if (isSubmitting || isUploading) return;
    if (displayName.trim().length < 2) {
      setNameError('Enter a name with at least 2 characters.');
      return;
    }
    setNameError(null);
    setUploadError(null);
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
              photoURL={photoURL || null}
              size={84}
            />
          </View>
          <AppButton
            title={isUploading ? 'Uploading...' : 'Upload photo'}
            variant="outline"
            size="sm"
            icon={Camera}
            loading={isUploading}
            disabled={isSubmitting || isUploading}
            onPress={() => void pickAndUploadImage()}
          />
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
            editable={!isSubmitting && !isUploading}
          />
          <AuthTextField
            label="Profile photo URL"
            value={photoURL}
            onChangeText={(value) => {
              setPhotoURL(value);
              setUploadError(null);
              clearError();
            }}
            helperText="Uploaded automatically via Cloudinary or paste an HTTPS URL."
            placeholder="https://"
            keyboardType="url"
            editable={!isSubmitting && !isUploading}
          />
          {uploadError ? <InlineMessage message={uploadError} /> : null}
          {profileError ? <InlineMessage message={profileError} /> : null}
          <AppButton
            title="Save changes"
            size="md"
            fullWidth
            loading={isSubmitting}
            disabled={!user || isUploading}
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
    gap: 12,
    marginBottom: 18,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 48,
    borderWidth: 2,
  },
});
