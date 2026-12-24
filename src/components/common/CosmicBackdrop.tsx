import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useThemeColors } from '@/theme/useThemeColors';

export function CosmicBackdrop() {
  const { mode } = useThemeColors();
  if (mode !== 'dark') return null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 210,
        overflow: 'hidden',
      }}
    >
      <Svg
        width="100%"
        height="210"
        viewBox="0 0 400 210"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="skyGlow" x1="0.5" y1="0" x2="0.5" y2="1">
            <Stop offset="0%" stopColor="#32266E" stopOpacity="0.28" />
            <Stop offset="65%" stopColor="#17152F" stopOpacity="0.12" />
            <Stop offset="100%" stopColor="#090B10" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d="M0 0 H400 V210 H0 Z" fill="url(#skyGlow)" />
      </Svg>
    </View>
  );
}
