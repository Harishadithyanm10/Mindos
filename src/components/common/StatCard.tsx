import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

type StatTone = 'primary' | 'success' | 'warning';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: StatTone;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
}: StatCardProps) {
  const { colors } = useThemeColors();
  const iconColor = {
    primary: colors.secondary,
    success: colors.success,
    warning: colors.warning,
  }[tone];

  return (
    <AppCard
      className="min-w-0 flex-1"
      padding="md"
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <View className="mb-3 flex-row items-center gap-2">
        <Icon size={16} color={iconColor} strokeWidth={2} />
        <AppText
          tone="secondary"
          numberOfLines={1}
          className="min-w-0 flex-1 text-xs font-medium"
        >
          {label}
        </AppText>
      </View>
      <AppText className="text-2xl font-semibold tracking-tight">{value}</AppText>
    </AppCard>
  );
}
