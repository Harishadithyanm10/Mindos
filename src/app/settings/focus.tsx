import { Pressable, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { focusDurationOptions, useSettingsStore } from '@/stores/settingsStore';
import { useThemeColors } from '@/theme/useThemeColors';

export default function FocusSettingsScreen() {
  const { colors } = useThemeColors();
  const focusDuration = useSettingsStore((state) => state.focusDuration);
  const setFocusDuration = useSettingsStore((state) => state.setFocusDuration);

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Focus" subtitle="Default session length" showBack />
      <AppCard padding="lg">
        <AppText tone="secondary" className="mb-4 text-sm leading-5">
          New focus sessions start with this length. You can change it any time.
        </AppText>
        <View accessibilityRole="radiogroup" accessibilityLabel="Focus duration" className="flex-row flex-wrap gap-2">
          {focusDurationOptions.map((minutes) => {
            const selected = focusDuration === minutes;
            return (
              <Pressable
                key={minutes}
                onPress={() => setFocusDuration(minutes)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${minutes} minutes`}
                className="min-h-12 min-w-[72px] flex-1 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: selected ? colors.accentSoft : colors.surfaceSecondary,
                  borderColor: selected ? colors.primary : colors.border,
                  borderWidth: selected ? 2 : 1,
                }}
              >
                <AppText
                  style={{ color: selected ? colors.secondary : colors.textSecondary }}
                  className="text-sm font-semibold"
                >
                  {minutes} min
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </AppCard>
    </ScreenContainer>
  );
}
