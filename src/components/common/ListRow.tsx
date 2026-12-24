import { PropsWithChildren, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useThemeColors } from '@/theme/useThemeColors';

interface ListRowProps extends PropsWithChildren {
  onPress?: () => void;
  accessibilityLabel?: string;
  showDivider?: boolean;
}

/**
 * A row inside a grouped list card. Pressable rows get hover/pressed and
 * keyboard-focus feedback; static rows render as a plain View.
 */
export function ListRow({
  children,
  onPress,
  accessibilityLabel,
  showDivider = true,
}: ListRowProps) {
  const { colors } = useThemeColors();
  const [focused, setFocused] = useState(false);
  const base = {
    minHeight: 52,
    borderBottomWidth: showDivider ? 1 : 0,
    borderBottomColor: colors.border,
  } as const;

  if (!onPress) {
    return (
      <View style={base} className="flex-row items-center gap-3 px-4">
        {children}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        base,
        {
          backgroundColor: pressed || focused ? colors.hover : 'transparent',
        },
      ]}
      className="flex-row items-center gap-3 px-4"
    >
      {children}
    </Pressable>
  );
}
