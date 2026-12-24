import { Pressable, View } from 'react-native';
import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { type ThemeMode, useThemeStore } from '@/stores/themeStore';
import { useThemeColors } from '@/theme/useThemeColors';

const options: { value: ThemeMode; label: string; description: string; icon: LucideIcon }[] = [
  { value: 'system', label: 'System', description: 'Match your device setting', icon: Monitor },
  { value: 'dark', label: 'Dark', description: 'Easier on the eyes at night', icon: Moon },
  { value: 'light', label: 'Light', description: 'Bright and clear in daylight', icon: Sun },
];

export default function AppearanceSettingsScreen() {
  const { colors } = useThemeColors();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Appearance" subtitle="Choose how MindOS looks" showBack />
      <AppCard padding="none" className="overflow-hidden">
        <View accessibilityRole="radiogroup" accessibilityLabel="Theme">
          {options.map(({ value, label, description, icon: Icon }, index) => {
            const selected = theme === value;
            return (
              <Pressable
                key={value}
                onPress={() => setTheme(value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${label}. ${description}`}
                className="min-h-[68px] flex-row items-center gap-3 px-4"
                style={({ pressed }) => ({
                  backgroundColor: pressed ? colors.hover : 'transparent',
                  borderBottomWidth: index < options.length - 1 ? 1 : 0,
                  borderBottomColor: colors.border,
                })}
              >
                <View
                  className="h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: selected ? colors.accentSoft : colors.surfaceSecondary }}
                >
                  <Icon size={19} color={selected ? colors.secondary : colors.muted} />
                </View>
                <View className="min-w-0 flex-1">
                  <AppText className="text-[15px] font-semibold">{label}</AppText>
                  <AppText tone="muted" className="mt-0.5 text-sm">
                    {description}
                  </AppText>
                </View>
                {selected ? <Check size={20} color={colors.secondary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </AppCard>
    </ScreenContainer>
  );
}
