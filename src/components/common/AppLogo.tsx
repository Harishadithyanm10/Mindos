import { View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

interface AppLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export function AppLogo({ size = 44, showWordmark = true }: AppLogoProps) {
  const { colors } = useThemeColors();
  const width = size * 1.6;
  const height = size;

  return (
    <View className="flex-row items-center gap-2.5" accessibilityLabel="MindOS">
      <Svg width={width} height={height} viewBox="0 0 160 100" fill="none">
        <Defs>
          <SvgLinearGradient id="infinityGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#A98BF5" />
            <Stop offset="45%" stopColor="#E9C98E" />
            <Stop offset="100%" stopColor="#F5C518" />
          </SvgLinearGradient>
          <SvgLinearGradient id="infinityHighlight" x1="100%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFF4CC" stopOpacity="0.9" />
            <Stop offset="50%" stopColor="#D6C2FF" stopOpacity="0.55" />
            <Stop offset="100%" stopColor="#F5C518" stopOpacity="0.85" />
          </SvgLinearGradient>
        </Defs>
        {/* Outer glow stroke */}
        <Path
          d="M44 26 C24 26 14 40 14 50 C14 60 24 74 44 74 C64 74 74 58 80 50 C86 42 96 26 116 26 C136 26 146 40 146 50 C146 60 136 74 116 74 C96 74 86 58 80 50 C74 42 64 26 44 26 Z"
          stroke="url(#infinityGrad)"
          strokeWidth={18}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.22}
        />
        {/* Main metallic ribbon */}
        <Path
          d="M44 26 C24 26 14 40 14 50 C14 60 24 74 44 74 C64 74 74 58 80 50 C86 42 96 26 116 26 C136 26 146 40 146 50 C146 60 136 74 116 74 C96 74 86 58 80 50 C74 42 64 26 44 26 Z"
          stroke="url(#infinityGrad)"
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner specular highlight */}
        <Path
          d="M44 26 C24 26 14 40 14 50 C14 60 24 74 44 74 C64 74 74 58 80 50 C86 42 96 26 116 26 C136 26 146 40 146 50 C146 60 136 74 116 74 C96 74 86 58 80 50 C74 42 64 26 44 26 Z"
          stroke="url(#infinityHighlight)"
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      {showWordmark ? (
        <AppText style={{ color: colors.text, fontSize: size * 0.56, lineHeight: size * 0.78, fontWeight: '800' }}>
          MindOS
        </AppText>
      ) : null}
    </View>
  );
}
