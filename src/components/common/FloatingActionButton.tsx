import { useState } from 'react';
import { Pressable } from 'react-native';
import { Plus } from 'lucide-react-native';
import { elevation } from '@/theme/elevation';
import { useThemeColors } from '@/theme/useThemeColors';

interface FloatingActionButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
}

export function FloatingActionButton({
  onPress,
  accessibilityLabel,
}: FloatingActionButtonProps) {
  const { colors } = useThemeColors();
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      className="absolute bottom-5 right-5 h-14 w-14 items-center justify-center rounded-full"
      style={({ pressed }) => [
        {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          borderWidth: focused ? 2 : 0,
          borderColor: colors.focusRing,
        },
        elevation.floating,
      ]}
    >
      <Plus size={24} color={colors.onPrimary} strokeWidth={2.2} />
    </Pressable>
  );
}
