import { Pressable, View } from 'react-native';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';
import { AppText } from './AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface InlineMessageProps {
  tone?: 'error' | 'success' | 'info';
  message: string;
  /** Recovery action, e.g. "Try again". */
  actionLabel?: string;
  onActionPress?: () => void;
  onDismiss?: () => void;
}

/** Persistent in-flow message for errors, confirmations and notices. */
export function InlineMessage({
  tone = 'error',
  message,
  actionLabel,
  onActionPress,
  onDismiss,
}: InlineMessageProps) {
  const { colors } = useThemeColors();
  const scheme = {
    error: { fg: colors.danger, bg: colors.dangerSoft, Icon: AlertCircle },
    success: { fg: colors.success, bg: colors.successSoft, Icon: CheckCircle2 },
    info: { fg: colors.textSecondary, bg: colors.surfaceSecondary, Icon: Info },
  }[tone];

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      style={{ backgroundColor: scheme.bg, borderColor: scheme.fg }}
      className="flex-row items-start gap-3 rounded-lg border px-3 py-3"
    >
      <View className="pt-0.5">
        <scheme.Icon size={16} color={scheme.fg} />
      </View>
      <View className="min-w-0 flex-1">
        <AppText className="text-sm leading-5">{message}</AppText>
        {actionLabel && onActionPress ? (
          <Pressable
            onPress={onActionPress}
            accessibilityRole="button"
            hitSlop={8}
            className="mt-1 min-h-8 justify-center self-start"
          >
            <AppText tone="accent" className="text-sm font-semibold">
              {actionLabel}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss message"
          hitSlop={12}
        >
          <X size={16} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
