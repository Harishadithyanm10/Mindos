import { View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  HelpCircle,
  Hourglass,
  Info,
  Palette,
  Shield,
  UserRound,
} from 'lucide-react-native';
import { Avatar } from '@/components/common/Avatar';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useAuthStore } from '@/stores/authStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useThemeStore } from '@/stores/themeStore';

const themeLabel = { system: 'System', dark: 'Dark', light: 'Light' } as const;

export default function SettingsScreen() {
  const user = useAuthStore((state) => state.user);
  const theme = useThemeStore((state) => state.theme);
  const focusDuration = useSettingsStore((state) => state.focusDuration);
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Your account';

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Settings" showBack />

      <AppCard variant="elevated" padding="lg">
        <View className="flex-row items-center gap-4">
          <Avatar
            name={user?.displayName ?? user?.email?.split('@')[0]}
            photoURL={user?.photoURL}
            size={56}
          />
          <View className="min-w-0 flex-1">
            <AppText numberOfLines={1} className="text-lg font-semibold">
              {displayName}
            </AppText>
            <AppText tone="muted" numberOfLines={1} className="mt-0.5 text-sm">
              {user?.email ?? 'Signed in'}
            </AppText>
          </View>
        </View>
      </AppCard>

      <AppCard padding="none" className="overflow-hidden">
        <SettingsRow
          icon={UserRound}
          title="Account"
          subtitle="Name and profile photo"
          onPress={() => router.push('/settings/account')}
        />
        <SettingsRow
          icon={Palette}
          title="Appearance"
          value={themeLabel[theme]}
          onPress={() => router.push('/settings/appearance')}
        />
        <SettingsRow
          icon={Bell}
          title="Notifications"
          subtitle="Choose which reminders you get"
          onPress={() => router.push('/settings/notifications')}
        />
        <SettingsRow
          icon={Hourglass}
          title="Focus"
          value={`${focusDuration} min`}
          showDivider={false}
          onPress={() => router.push('/settings/focus')}
        />
      </AppCard>

      <AppCard padding="none" className="overflow-hidden">
        <SettingsRow
          icon={Shield}
          title="Data & privacy"
          subtitle="Your data and account deletion"
          onPress={() => router.push('/settings/privacy')}
        />
        <SettingsRow
          icon={HelpCircle}
          title="Help"
          subtitle="Using tasks, habits, focus and more"
          onPress={() => router.push('/settings/help')}
        />
        <SettingsRow
          icon={Info}
          title="About MindOS"
          showDivider={false}
          onPress={() => router.push('/settings/about')}
        />
      </AppCard>
    </ScreenContainer>
  );
}
