import { useEffect } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Bell, BriefcaseBusiness, CalendarDays, CheckSquare2, Flame, Hourglass } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { SettingsSwitch } from '@/components/settings/SettingsSwitch';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { InlineMessage } from '@/components/ui/InlineMessage';
import { useAuthStore } from '@/stores/authStore';
import { useNotificationStore } from '@/stores/notificationStore';
import {
  defaultReminderPreferences,
  reminderCategories,
  useSettingsStore,
} from '@/stores/settingsStore';
import { useThemeColors } from '@/theme/useThemeColors';

const categoryMeta = {
  tasks: { label: 'Task reminders', description: 'When a task with a reminder is due', icon: CheckSquare2 },
  habits: { label: 'Habit reminders', description: 'At the time you set for each habit', icon: Flame },
  calendar: { label: 'Calendar events', description: 'Before events you schedule', icon: CalendarDays },
  career: { label: 'Career deadlines & interviews', description: 'Application deadlines and interviews', icon: BriefcaseBusiness },
  focus: { label: 'Focus session completion', description: 'When a focus session finishes', icon: Hourglass },
} as const;

export default function NotificationSettingsScreen() {
  const { colors } = useThemeColors();
  const user = useAuthStore((state) => state.user);
  const reminderPreferencesByUser = useSettingsStore((state) => state.reminderPreferencesByUser);
  const setReminderPreference = useSettingsStore((state) => state.setReminderPreference);
  const permissionStatus = useNotificationStore((state) => state.permissionStatus);
  const error = useNotificationStore((state) => state.error);
  const refreshPermission = useNotificationStore((state) => state.refreshPermission);
  const requestPermission = useNotificationStore((state) => state.requestPermission);
  const clearError = useNotificationStore((state) => state.clearError);

  const preferences = user?.uid
    ? reminderPreferencesByUser[user.uid] ?? defaultReminderPreferences
    : defaultReminderPreferences;

  useEffect(() => {
    void refreshPermission();
  }, [refreshPermission]);

  const toggle = async (category: (typeof reminderCategories)[number], enabled: boolean) => {
    clearError();
    if (!enabled) {
      const granted = await requestPermission();
      if (!granted) return;
    }
    if (user?.uid) setReminderPreference(user.uid, category, !enabled);
  };

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Notifications" subtitle="Local reminders on this device" showBack />

      {permissionStatus === 'denied' ? (
        <InlineMessage
          message="Notifications are turned off for MindOS on this device."
          actionLabel="Open device settings"
          onActionPress={() => void Linking.openSettings()}
        />
      ) : null}
      {error ? <InlineMessage message={error} onDismiss={clearError} /> : null}

      <AppCard padding="none" className="overflow-hidden">
        {reminderCategories.map((category, index) => {
          const meta = categoryMeta[category];
          const Icon = meta.icon ?? Bell;
          const enabled = preferences[category];
          return (
            <Pressable
              key={category}
              onPress={() => void toggle(category, enabled)}
              accessibilityRole="switch"
              accessibilityState={{ checked: enabled }}
              accessibilityLabel={`${meta.label}. ${meta.description}`}
              className="min-h-[68px] flex-row items-center gap-3 px-4"
              style={{
                borderBottomWidth: index < reminderCategories.length - 1 ? 1 : 0,
                borderBottomColor: colors.border,
              }}
            >
              <View
                className="h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: colors.accentSoft }}
              >
                <Icon size={19} color={colors.secondary} />
              </View>
              <View className="min-w-0 flex-1 py-3">
                <AppText className="text-[15px] font-semibold">{meta.label}</AppText>
                <AppText tone="muted" className="mt-0.5 text-sm">
                  {meta.description}
                </AppText>
              </View>
              <SettingsSwitch
                value={enabled}
                onValueChange={() => void toggle(category, enabled)}
                accessibilityLabel={`${meta.label} notifications`}
              />
            </Pressable>
          );
        })}
      </AppCard>
    </ScreenContainer>
  );
}
