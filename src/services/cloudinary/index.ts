import { Platform } from 'react-native';

interface CloudinaryUploadResponse {
  secure_url?: string;
  error?: { message?: string };
}

/**
 * Uploads a local image URI (from expo-image-picker) to Cloudinary using an
 * unsigned upload preset and returns the HTTPS secure_url.
 */
export async function uploadImageToCloudinary(
  uri: string,
  mimeType = 'image/jpeg',
): Promise<string> {
  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Cloudinary is not configured. Set EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME and EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET in your .env file.',
    );
  }

  const formData = new FormData();

  if (Platform.OS === 'web') {
    const blobResponse = await fetch(uri);
    const blob = await blobResponse.blob();
    formData.append('file', blob);
  } else {
    const extension = mimeType.split('/')[1] || 'jpg';
    formData.append('file', {
      uri,
      name: `avatar.${extension}`,
      type: mimeType,
    } as never);
  }

  formData.append('upload_preset', uploadPreset);
  formData.append('folder', 'mindos/avatars');

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    },
  );

  const data = (await response.json()) as CloudinaryUploadResponse;
  if (!response.ok || !data.secure_url) {
    throw new Error(
      data.error?.message ?? 'Cloudinary image upload failed. Try again.',
    );
  }

  return data.secure_url;
}
