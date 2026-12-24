import { Pressable, View } from 'react-native';
import { useThemeColors } from '@/theme/useThemeColors';

interface SettingsSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
}

export function SettingsSwitch({
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
}: SettingsSwitchProps) {
  const { colors } = useThemeColors();

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      className="h-8 w-14 justify-center rounded-full px-1"
      style={{
        backgroundColor: value ? colors.primary : colors.hover,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <View
        className="h-6 w-6 rounded-full"
        style={{
          alignSelf: value ? 'flex-end' : 'flex-start',
          backgroundColor: value ? colors.onPrimary : colors.muted,
        }}
      />
    </Pressable>
  );
}
