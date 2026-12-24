import { useColorScheme } from 'react-native';
import { colors } from './colors';
import { useThemeStore } from '@/stores/themeStore';

export function useThemeColors() {
  const preference = useThemeStore((state) => state.theme);
  const systemScheme = useColorScheme();
  const mode =
    preference === 'system'
      ? systemScheme === 'light'
        ? 'light'
        : 'dark'
      : preference;

  return { colors: colors[mode], mode, preference };
}
