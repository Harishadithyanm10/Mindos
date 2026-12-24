import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppCard } from "@/components/ui/AppCard";
import { AppText } from "@/components/ui/AppText";
import { AppLogo } from "@/components/common/AppLogo";
import { AppButton } from "@/components/ui/AppButton";
import { useThemeColors } from "@/theme/useThemeColors";

interface AuthErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export function AuthErrorScreen({ message, onRetry }: AuthErrorScreenProps) {
  const { colors } = useThemeColors();

  return (
    <SafeAreaView
      className="flex-1 px-5"
      style={{ backgroundColor: colors.background }}
    >
      <View className="w-full max-w-md flex-1 justify-center self-center">
        <AppCard padding="lg">
          <View className="mb-5">
            <AppLogo size={36} />
          </View>
          <AppText accessibilityRole="header" className="mb-2 text-xl font-semibold">
            Sign-in is unavailable
          </AppText>
          <AppText tone="secondary" accessibilityRole="alert" className="text-sm leading-5">
            {message}
          </AppText>
          <View className="mt-5">
            <AppButton title="Try again" fullWidth onPress={onRetry} />
          </View>
        </AppCard>
      </View>
    </SafeAreaView>
  );
}
