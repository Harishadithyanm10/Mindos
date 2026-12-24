import { useState } from 'react';
import { Image, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface AvatarProps {
  name?: string | null;
  photoURL?: string | null;
  size?: number;
}

export function Avatar({ name, photoURL, size = 44 }: AvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const { colors } = useThemeColors();
  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'M';

  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full"
      style={{
        width: size,
        height: size,
        backgroundColor: colors.accentSoft,
        borderColor: colors.border,
        borderWidth: 1,
      }}
    >
      {photoURL && !imageFailed ? (
        <Image
          source={{ uri: photoURL }}
          onError={() => setImageFailed(true)}
          accessibilityLabel={`${name ?? 'User'} profile photo`}
          style={{ width: size, height: size }}
        />
      ) : (
        <AppText tone="accent" className="font-semibold">
          {initials}
        </AppText>
      )}
    </View>
  );
}
