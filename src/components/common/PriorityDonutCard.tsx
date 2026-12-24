import { View } from 'react-native';
import { Donut3D } from '@/components/insights/Donut3D';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface PriorityDonutCardProps {
  high: number;
  medium: number;
  low: number;
  completionPct: number;
}

/** Priority breakdown of the current task list as a 3D ring. */
export function PriorityDonutCard({
  high,
  medium,
  low,
  completionPct,
}: PriorityDonutCardProps) {
  const { colors } = useThemeColors();
  const items = [
    { label: 'High', value: high, color: colors.danger },
    { label: 'Medium', value: medium, color: colors.warning },
    { label: 'Low', value: low, color: colors.success },
  ];

  return (
    <AppCard padding="lg" className="mt-2">
      <AppText className="mb-2 text-base font-semibold">Priority mix</AppText>
      <Donut3D
        segments={items}
        trackColor={colors.hover}
        centerLabel={`${completionPct}%`}
        centerCaption="complete"
        animationKey={`${high}-${medium}-${low}`}
        accessibilityLabel={`${high} high, ${medium} medium and ${low} low priority tasks. ${completionPct} percent complete.`}
      />
      <View className="mt-3 flex-row flex-wrap justify-center gap-x-5 gap-y-2">
        {items.map((item) => (
          <View key={item.label} className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <AppText tone="secondary" className="text-sm">
              {item.label} {item.value}
            </AppText>
          </View>
        ))}
      </View>
    </AppCard>
  );
}
