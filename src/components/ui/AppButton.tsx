import { useState } from 'react';
import { ActivityIndicator, Pressable, PressableProps, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { elevation } from '@/theme/elevation';
import { radius } from '@/theme/radius';
import type { LucideIcon } from 'lucide-react-native';
import { useThemeColors } from '@/theme/useThemeColors';
import { AppText } from './AppText';

export type AppButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';

interface AppButtonProps extends Omit<PressableProps, 'children'> {
  title: string;
  variant?: AppButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  /** Shows a spinner beside the label and blocks further presses. */
  loading?: boolean;
  fullWidth?: boolean;
  icon?: LucideIcon;
  className?: string;
}

const heights = { sm: 40, md: 48, lg: 56 } as const;
const horizontalPaddings = { sm: 16, md: 20, lg: 24 } as const;
const verticalPaddings = { sm: 8, md: 12, lg: 14 } as const;

/**
 * Single button used across the app.
 * - primary: the one main action on a surface
 * - secondary / outline: supporting actions
 * - ghost: low-emphasis, inline actions
 * - danger: destructive actions (filled, so it reads differently from primary)
 */
export function AppButton({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  icon: Icon,
  className = '',
  disabled,
  style,
  onFocus,
  onBlur,
  ...props
}: AppButtonProps) {
  const { colors } = useThemeColors();
  const [focused, setFocused] = useState(false);
  const isDisabled = Boolean(disabled || loading);

  const palette = {
    primary: {
      bg: colors.primary,
      pressed: colors.primaryPressed,
      border: colors.primary,
      fg: colors.onPrimary,
    },
    danger: {
      bg: colors.dangerSolid,
      pressed: colors.dangerSolid,
      border: colors.dangerSolid,
      fg: colors.onDanger,
    },
    secondary: {
      bg: colors.surfaceSecondary,
      pressed: colors.hover,
      border: colors.border,
      fg: colors.text,
    },
    outline: {
      bg: 'transparent',
      pressed: colors.hover,
      border: colors.borderStrong,
      fg: colors.text,
    },
    ghost: {
      bg: 'transparent',
      pressed: colors.hover,
      border: 'transparent',
      fg: colors.textSecondary,
    },
  }[variant];

  const gradientColors: [string, string] | null =
    variant === 'primary'
      ? [colors.gradientStart, colors.gradientEnd]
      : variant === 'danger'
        ? [colors.dangerSolid, colors.dangerSolid]
        : null;
  const glow =
    variant === 'primary' && !isDisabled ? elevation.glow(colors.primary) : undefined;

  const label = (
    <View className="flex-row items-center justify-center gap-2">
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : Icon ? (
        <Icon size={16} color={palette.fg} strokeWidth={2.2} />
      ) : null}
      <AppText
        numberOfLines={1}
        style={{
          color: palette.fg,
          fontSize: size === 'sm' ? 13 : size === 'lg' ? 15 : 14,
          lineHeight: 20,
        }}
        className="font-semibold"
      >
        {title}
      </AppText>
    </View>
  );

  return (
    <Pressable
      {...props}
      disabled={isDisabled}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      accessibilityRole={props.accessibilityRole ?? 'button'}
      accessibilityLabel={props.accessibilityLabel ?? title}
      accessibilityState={{
        ...props.accessibilityState,
        disabled: isDisabled,
        busy: loading,
      }}
      hitSlop={size === 'sm' ? 4 : props.hitSlop}
      style={(state) => [
        {
          height: heights[size],
          borderRadius: size === 'sm' ? radius.lg : radius.xl,
          overflow: 'hidden',
          backgroundColor: gradientColors ? gradientColors[1] : state.pressed ? palette.pressed : palette.bg,
          borderColor: focused ? colors.focusRing : palette.border,
          borderWidth: focused ? 2 : 1,
          opacity: disabled && !loading ? 0.45 : state.pressed ? 0.92 : 1,
          transform: [{ scale: state.pressed ? 0.985 : 1 }],
        },
        glow,
        typeof style === 'function' ? style(state) : style,
      ]}
      className={`${fullWidth ? 'w-full' : 'self-start'} ${className}`}
    >
      {gradientColors ? (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            flex: 1,
            paddingHorizontal: horizontalPaddings[size],
            paddingVertical: verticalPaddings[size],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {label}
        </LinearGradient>
      ) : (
        <View
          style={{
            flex: 1,
            paddingHorizontal: horizontalPaddings[size],
            paddingVertical: verticalPaddings[size],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {label}
        </View>
      )}
    </Pressable>
  );
}
