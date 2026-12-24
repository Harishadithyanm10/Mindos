import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useThemeColors } from '@/theme/useThemeColors';

interface CheckboxProps {
  checked: boolean;
  onToggle: () => void;
  accessibilityLabel: string;
  /** Shows a spinner while the change is being saved. */
  busy?: boolean;
  disabled?: boolean;
  /** Fill colour when checked. Defaults to the accent. */
  color?: string;
}

/** 20px box inside a 44px touch target. */
export function Checkbox({
  checked,
  onToggle,
  accessibilityLabel,
  busy = false,
  disabled = false,
  color,
}: CheckboxProps) {
  const { colors } = useThemeColors();
  const [focused, setFocused] = useState(false);
  const fill = color ?? colors.primary;

  return (
    <Pressable
      onPress={onToggle}
      disabled={disabled || busy}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: disabled || busy, busy }}
      accessibilityLabel={accessibilityLabel}
      className="h-11 w-11 items-center justify-center"
    >
      <View
        className="h-5 w-5 items-center justify-center rounded-md"
        style={{
          borderWidth: focused ? 2 : 1.5,
          borderColor: focused
            ? colors.focusRing
            : checked
              ? fill
              : colors.borderStrong,
          backgroundColor: checked ? fill : 'transparent',
        }}
      >
        {busy ? (
          <ActivityIndicator size="small" color={checked ? colors.onPrimary : colors.muted} style={{ transform: [{ scale: 0.6 }] }} />
        ) : checked ? (
          <Check size={13} color={colors.onPrimary} strokeWidth={3} />
        ) : null}
      </View>
    </Pressable>
  );
}
