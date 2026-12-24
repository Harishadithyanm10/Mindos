import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a back button that returns to the previous screen. */
  showBack?: boolean;
  /** Trailing actions (icon buttons, a primary button). */
  actions?: ReactNode;
}

/** Page title row shared by every screen: title, optional subtitle, actions. */
export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  actions,
}: ScreenHeaderProps) {
  const { colors } = useThemeColors();

  return (
    <View className="flex-row items-center gap-2">
      {showBack ? (
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={6}
          className="-ml-2 h-11 w-11 items-center justify-center rounded-lg"
        >
          <ChevronLeft size={22} color={colors.textSecondary} />
        </Pressable>
      ) : null}
      <View className="min-w-0 flex-1">
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          className="text-[26px] font-semibold leading-8 tracking-tight"
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText tone="muted" numberOfLines={1} className="mt-0.5 text-sm">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actions ? <View className="flex-row items-center gap-2">{actions}</View> : null}
    </View>
  );
}
