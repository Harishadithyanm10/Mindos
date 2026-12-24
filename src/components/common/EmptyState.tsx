import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onActionPress?: () => void;
}

/** Explains why a list is empty and offers the next step. */
export function EmptyState({
  title,
  description,
  icon: Icon,
  actionLabel,
  onActionPress,
}: EmptyStateProps) {
  const { colors } = useThemeColors();

  return (
    <View className="items-center px-6 py-10">
      {Icon ? (
        <View
          className="mb-4 h-16 w-16 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: colors.accentSoft,
            borderWidth: 1,
            borderColor: colors.borderStrong,
          }}
        >
          <Icon color={colors.primary} size={30} strokeWidth={1.75} />
        </View>
      ) : null}
      <AppText className="text-center text-base font-semibold">{title}</AppText>
      <AppText
        tone="secondary"
        className="mt-1 max-w-xs text-center text-sm leading-5"
      >
        {description}
      </AppText>
      {actionLabel && onActionPress ? (
        <View className="mt-4">
          <AppButton
            title={actionLabel}
            variant="secondary"
            size="sm"
            onPress={onActionPress}
          />
        </View>
      ) : null}
    </View>
  );
}
