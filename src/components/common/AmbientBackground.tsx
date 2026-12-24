import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * Soft colour glow behind every screen. Pure decoration: it is hidden from
 * assistive tech and never intercepts touches.
 */
export function AmbientBackground() {
  const { mode } = useThemeColors();
  const gold = mode === 'dark' ? '#F5C518' : '#FFB39C';
  const lavender = mode === 'dark' ? '#A98BF5' : '#A9E9DF';
  const strength = mode === 'dark' ? 0.11 : 0.16;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="orbA" cx="50%" cy="6%" rx="75%" ry="38%" fx="50%" fy="6%">
            <Stop offset="0" stopColor={gold} stopOpacity={strength} />
            <Stop offset="1" stopColor={gold} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="orbB" cx="95%" cy="22%" rx="60%" ry="30%" fx="95%" fy="22%">
            <Stop offset="0" stopColor={lavender} stopOpacity={strength * 0.75} />
            <Stop offset="1" stopColor={lavender} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#orbA)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#orbB)" />
      </Svg>
    </View>
  );
}
