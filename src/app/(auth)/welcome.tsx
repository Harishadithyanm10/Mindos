import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { AppLogo } from '@/components/common/AppLogo';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

export default function WelcomeScreen() {
  const { colors } = useThemeColors();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={['#1E1833', '#0D0C12', '#1C160C']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="orbGold" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#F5C518" stopOpacity="0.85" />
            <Stop offset="100%" stopColor="#705408" stopOpacity="0.1" />
          </RadialGradient>
          <RadialGradient id="orbLav" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#A98BF5" stopOpacity="0.8" />
            <Stop offset="100%" stopColor="#322361" stopOpacity="0.15" />
          </RadialGradient>
        </Defs>
        <Path
          d="M0 0 H420 V260 C320 340 220 200 120 300 C40 380 0 320 0 320 Z"
          fill="rgba(169, 139, 245, 0.14)"
        />
        <Circle cx="12%" cy="10%" r="48" fill="url(#orbLav)" />
        <Circle cx="82%" cy="22%" r="64" fill="url(#orbGold)" />
        <Circle cx="18%" cy="76%" r="44" fill="url(#orbGold)" />
        <Circle cx="84%" cy="86%" r="82" fill="url(#orbLav)" />
      </Svg>

      <View style={styles.center}>
        <AppLogo size={54} showWordmark={false} />
        <AppText style={[styles.title, { color: colors.text }]}>
          Welcome Back!
        </AppText>
        <AppText tone="secondary" style={styles.subtitle}>
          Enter details to get your personal account
        </AppText>

        <View style={styles.actions}>
          <AppButton
            title="Sign in  →"
            variant="outline"
            fullWidth
            size="lg"
            style={[styles.pillBtn, { borderColor: 'rgba(255,255,255,0.28)' }]}
            onPress={() => router.push('/(auth)/login')}
          />
          <AppButton
            title="Sign up  →"
            variant="primary"
            fullWidth
            size="lg"
            style={styles.pillBtn}
            onPress={() => router.push('/(auth)/register')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 18,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 280,
  },
  actions: {
    width: '100%',
    maxWidth: 320,
    gap: 14,
    marginTop: 36,
  },
  pillBtn: {
    borderRadius: 999,
  },
});
