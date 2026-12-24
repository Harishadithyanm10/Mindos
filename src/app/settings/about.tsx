import { View } from 'react-native';
import { BriefcaseBusiness, CalendarDays, CheckSquare2, Flame, Hourglass, NotebookPen } from 'lucide-react-native';
import { AppLogo } from '@/components/common/AppLogo';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

const modules = [
  { icon: CheckSquare2, label: 'Tasks' },
  { icon: Flame, label: 'Habits' },
  { icon: CalendarDays, label: 'Calendar' },
  { icon: NotebookPen, label: 'Notes' },
  { icon: Hourglass, label: 'Focus' },
  { icon: BriefcaseBusiness, label: 'Career' },
];

export default function AboutSettingsScreen() {
  const { colors } = useThemeColors();

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="About MindOS" showBack />
      <AppCard padding="lg">
        <AppLogo size={44} />
        <AppText tone="secondary" className="mt-4 text-sm leading-5">
          MindOS keeps your tasks, habits, calendar, notes, focus time and job
          search in one workspace, with weekly insights drawn from what you
          actually do.
        </AppText>
      </AppCard>
      <AppCard padding="lg">
        <AppText className="mb-3 text-base font-semibold">What’s inside</AppText>
        <View className="flex-row flex-wrap gap-2">
          {modules.map(({ icon: Icon, label }) => (
            <View
              key={label}
              className="flex-row items-center gap-2 rounded-lg px-3 py-2"
              style={{ backgroundColor: colors.surfaceSecondary }}
            >
              <Icon size={15} color={colors.secondary} />
              <AppText className="text-sm font-medium">{label}</AppText>
            </View>
          ))}
        </View>
      </AppCard>
    </ScreenContainer>
  );
}
