import { useState } from 'react';
import { View } from 'react-native';
import { ShieldAlert } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppButton } from '@/components/ui/AppButton';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { DeleteAccountModal } from '@/features/auth/components/DeleteAccountModal';
import { useThemeColors } from '@/theme/useThemeColors';

export default function PrivacySettingsScreen() {
  const { colors } = useThemeColors();
  const [deleteVisible, setDeleteVisible] = useState(false);

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Data & privacy" showBack />

      <AppCard padding="lg">
        <AppText className="text-base font-semibold">Your data</AppText>
        <AppText tone="secondary" className="mt-2 text-sm leading-5">
          Your tasks, habits, calendar events, notes, focus sessions and job
          applications are saved to your MindOS account so they follow you when
          you sign in. Theme, focus length and reminder choices are stored on
          this device.
        </AppText>
      </AppCard>

      <AppCard padding="lg" style={{ borderColor: colors.danger }}>
        <View className="flex-row items-center gap-3">
          <View
            className="h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: colors.dangerSoft }}
          >
            <ShieldAlert color={colors.danger} size={19} />
          </View>
          <View className="min-w-0 flex-1">
            <AppText className="text-base font-semibold">Delete account</AppText>
            <AppText tone="muted" className="mt-0.5 text-sm">
              Permanently remove your account and its data.
            </AppText>
          </View>
        </View>
        <View className="mt-4 w-full">
          <AppButton
            title="Delete account"
            variant="danger"
            size="md"
            fullWidth
            onPress={() => setDeleteVisible(true)}
          />
        </View>
      </AppCard>

      <DeleteAccountModal visible={deleteVisible} onClose={() => setDeleteVisible(false)} />
    </ScreenContainer>
  );
}
