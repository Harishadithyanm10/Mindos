import { StyleSheet, Text, TextProps } from 'react-native';
import { useThemeColors } from '@/theme/useThemeColors';

export type AppTextTone =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'inverse';

interface AppTextProps extends TextProps {
  className?: string;
  tone?: AppTextTone;
}

function resolveInterFamily(
  style: TextProps['style'],
  className: string,
): string {
  const flat = StyleSheet.flatten(style);
  const weight = flat?.fontWeight;

  if (weight === '800' || weight === '900' || className.includes('font-extrabold')) {
    return 'Inter_800ExtraBold';
  }
  if (weight === '700' || weight === 'bold' || className.includes('font-bold')) {
    return 'Inter_700Bold';
  }
  if (weight === '600' || className.includes('font-semibold')) {
    return 'Inter_600SemiBold';
  }
  if (weight === '500' || className.includes('font-medium')) {
    return 'Inter_500Medium';
  }
  return 'Inter_400Regular';
}

export function AppText({
  className = '',
  tone = 'primary',
  style,
  ...props
}: AppTextProps) {
  const { colors } = useThemeColors();
  const toneColors: Record<AppTextTone, string> = {
    primary: colors.text,
    secondary: colors.textSecondary,
    muted: colors.muted,
    accent: colors.secondary,
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
    inverse: colors.onPrimary,
  };
  const flat = StyleSheet.flatten(style) ?? {};
  const fontFamily = resolveInterFamily(style, className);

  return (
    <Text
      {...props}
      style={[
        flat,
        {
          color: flat.color ?? toneColors[tone],
          fontFamily,
          fontWeight: undefined,
        },
      ]}
      className={`text-base ${className}`}
    />
  );
}