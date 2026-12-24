import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { AppLogo } from '@/components/common/AppLogo';

export function SplashLoader({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const float = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    float.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
    spin.value = withRepeat(withTiming(360, { duration: 1100, easing: Easing.linear }), -1, false);
  }, [float, spin]);

  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(onDone, 450);
    return () => clearTimeout(id);
  }, [ready, onDone]);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -8 * float.value }, { scale: 1 + 0.03 * float.value }],
  }));

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  return (
    <Animated.View exiting={FadeOut.duration(350)} style={[StyleSheet.absoluteFill, styles.root]}>
      <LinearGradient colors={['#15131F', '#0C0B10', '#161420']} style={StyleSheet.absoluteFill} />
      <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="splashGlow" cx="50%" cy="40%" rx="55%" ry="35%">
            <Stop offset="0" stopColor="#F5C518" stopOpacity="0.16" />
            <Stop offset="0.5" stopColor="#A98BF5" stopOpacity="0.06" />
            <Stop offset="1" stopColor="#0C0B10" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#splashGlow)" />
        <Path
          d="M-20 120 Q 120 40 260 110 T 460 70"
          stroke="rgba(245,197,24,0.09)"
          strokeWidth={1.2}
          fill="none"
        />
        <Path
          d="M-20 640 Q 110 560 250 630 T 460 590"
          stroke="rgba(245,197,24,0.08)"
          strokeWidth={1.2}
          fill="none"
        />
      </Svg>

      <View style={styles.center}>
        <Animated.View entering={FadeIn.duration(600)}>
          <Animated.View style={logoStyle}>
            <AppLogo size={110} showWordmark={false} />
          </Animated.View>
        </Animated.View>

        <Animated.Text entering={FadeInDown.delay(180)} style={styles.name}>
          MindOS
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(280)} style={styles.tag}>
          Task Management & To-Do List
        </Animated.Text>

        <Animated.View style={[styles.spinnerWrap, spinnerStyle]}>
          <Svg width={38} height={38} viewBox="0 0 38 38">
            <Defs>
              <SvgGrad id="spinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#F5C518" />
                <Stop offset="100%" stopColor="#A98BF5" />
              </SvgGrad>
            </Defs>
            <Circle
              cx={19}
              cy={19}
              r={15}
              stroke="rgba(255,255,255,0.10)"
              strokeWidth={3.5}
              fill="none"
            />
            <Circle
              cx={19}
              cy={19}
              r={15}
              stroke="url(#spinGrad)"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeDasharray="64 32"
              fill="none"
            />
          </Svg>
        </Animated.View>
      </View>

      <Text style={styles.footer}>Powered by MindOS  •  Version 2.0</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  name: { color: '#FFFFFF', fontSize: 40, fontFamily: 'Inter_800ExtraBold', marginTop: 8, textAlign: 'center' },
  tag: { color: '#B49EF8', fontSize: 15, fontFamily: 'Inter_500Medium', marginTop: 4, textAlign: 'center' },
  spinnerWrap: { marginTop: 48, width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  footer: { color: '#85828F', fontSize: 12, fontFamily: 'Inter_400Regular', textAlign: 'center', marginBottom: 36 },
});
