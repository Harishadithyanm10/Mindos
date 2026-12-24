import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

/** Compact single-choice switch for changing what a section shows. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  const { colors } = useThemeColors();

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className="flex-row rounded-xl p-1"
      style={{ backgroundColor: colors.surfaceSecondary, borderColor: colors.border, borderWidth: 1 }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            className="min-h-10 flex-1 items-center justify-center rounded-lg"
            style={{
              backgroundColor: selected ? colors.elevated : 'transparent',
              borderColor: selected ? colors.borderStrong : 'transparent',
              borderWidth: 1,
            }}
          >
            <AppText
              style={{ color: selected ? colors.text : colors.textSecondary }}
              className="text-sm font-semibold"
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
