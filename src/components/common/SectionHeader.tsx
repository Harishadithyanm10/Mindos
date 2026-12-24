import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
}: SectionHeaderProps) {
  const { colors } = useThemeColors();

  return (
    <View className="mb-3 flex-row items-center justify-between gap-3">
      <View className="min-w-0 flex-1">
        <AppText
          accessibilityRole="header"
          className="text-base font-semibold"
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText tone="muted" className="mt-0.5 text-sm">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityLabel={`${actionLabel}, ${title}`}
          className="min-h-11 flex-row items-center gap-0.5 pl-2"
        >
          <AppText tone="accent" className="text-sm font-medium">
            {actionLabel}
          </AppText>
          <ChevronRight size={16} color={colors.secondary} />
        </Pressable>
      ) : null}
    </View>
  );
}
