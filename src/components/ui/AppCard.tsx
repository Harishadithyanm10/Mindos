import { View, ViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeColors } from '@/theme/useThemeColors';
import { elevation } from '@/theme/elevation';
import { radius } from '@/theme/radius';

interface AppCardProps extends ViewProps {
  children: React.ReactNode;
  /**
   * - default: layered gradient surface with a soft shadow
   * - outlined: transparent with a stronger border
   * - elevated: stronger shadow for content that floats above the page
   * - hero: brand gradient for the one featured card on a screen
   */
  variant?: 'default' | 'outlined' | 'elevated' | 'hero';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
}

const paddings = { none: 0, sm: 8, md: 16, lg: 20 } as const;

export function AppCard({
  children,
  variant = 'default',
  padding = 'md',
  className = '',
  style,
  ...props
}: AppCardProps) {
  const { colors, mode } = useThemeColors();

  const gradient: [string, string] =
    variant === 'hero'
      ? [colors.gradientStart, colors.gradientEnd]
      : variant === 'outlined'
        ? ['transparent', 'transparent']
        : [colors.cardTop, colors.cardBottom];

  const borderColor =
    variant === 'hero'
      ? 'rgba(255,255,255,0.22)'
      : variant === 'outlined'
        ? colors.borderStrong
        : colors.border;

  const shadow =
    variant === 'hero'
      ? elevation.glow(colors.primary)
      : variant === 'elevated'
        ? elevation.floating
        : variant === 'outlined'
          ? elevation.none
          : mode === 'light'
            ? elevation.raised
            : elevation.none;

  return (
    <View
      {...props}
      className={className}
      style={[
        {
          borderRadius: radius.xl,
          backgroundColor: variant === 'outlined' ? 'transparent' : colors.surface,
        },
        shadow,
        style,
      ]}
    >
      <LinearGradient
        colors={gradient}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={{
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor,
          padding: paddings[padding],
          overflow: 'hidden',
        }}
      >
        {variant !== 'outlined' ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 14,
              right: 14,
              height: 1,
              backgroundColor: variant === 'hero' ? 'rgba(255,255,255,0.35)' : colors.highlight,
            }}
          />
        ) : null}
        {children}
      </LinearGradient>
    </View>
  );
}
