import { View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { AppLogo } from '@/components/common/AppLogo';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

export function AuthBrandHeader() {
  const { colors } = useThemeColors();
  return (
    <View style={{ alignItems: 'center', gap: 10, marginBottom: 20 }}>
      <Animated.View entering={ZoomIn.springify()}>
        <AppLogo size={90} showWordmark={false} />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(150)}>
        <AppText style={{ color: colors.text, fontSize: 22, lineHeight: 29, fontWeight: '800', textAlign: 'center' }}>
          Stay on top of your tasks and projects.
        </AppText>
      </Animated.View>
    </View>
  );
}
