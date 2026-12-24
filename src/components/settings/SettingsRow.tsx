import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface SettingsRowProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  value?: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
  showDivider?: boolean;
}

/** Navigable row for the settings hub: icon tile, title, optional value, chevron. */
export function SettingsRow({
  icon: Icon,
  title,
  subtitle,
  value,
  onPress,
  tone = 'default',
  showDivider = true,
}: SettingsRowProps) {
  const { colors } = useThemeColors();
  const [focused, setFocused] = useState(false);
  const tint = tone === 'danger' ? colors.danger : colors.secondary;

  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={value ? `${title}, ${value}` : title}
      style={({ pressed }) => ({
        minHeight: 64,
        backgroundColor: pressed || focused ? colors.hover : 'transparent',
        borderBottomWidth: showDivider ? 1 : 0,
        borderBottomColor: colors.border,
      })}
      className="flex-row items-center gap-3 px-4"
    >
      <View
        className="h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: tone === 'danger' ? colors.dangerSoft : colors.accentSoft }}
      >
        <Icon size={19} color={tint} />
      </View>
      <View className="min-w-0 flex-1 py-3">
        <AppText
          className="text-[15px] font-semibold"
          style={tone === 'danger' ? { color: colors.danger } : undefined}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText tone="muted" numberOfLines={1} className="mt-0.5 text-sm">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText tone="secondary" className="text-sm">
          {value}
        </AppText>
      ) : null}
      <ChevronRight size={18} color={colors.muted} />
    </Pressable>
  );
}
