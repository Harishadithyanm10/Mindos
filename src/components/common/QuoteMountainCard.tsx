import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGrad,
  Path,
  Stop,
} from 'react-native-svg';
import { Heart } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

export function QuoteMountainCard() {
  const { colors, mode } = useThemeColors();

  return (
    <View
      style={[
        styles.container,
        {
          borderColor:
            mode === 'dark' ? 'rgba(139, 92, 246, 0.28)' : colors.border,
        },
      ]}
    >
      <LinearGradient
        colors={['#2E1A59', '#673377', '#9F525C']}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={styles.gradient}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg
            width="100%"
            height="168"
            viewBox="0 0 360 168"
            preserveAspectRatio="none"
          >
            <Defs>
              <SvgGrad id="sunGlowCard" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#FEF08A" stopOpacity="0.98" />
                <Stop offset="100%" stopColor="#FB923C" stopOpacity="0.35" />
              </SvgGrad>
            </Defs>
            <Circle cx="180" cy="74" r="24" fill="url(#sunGlowCard)" />
            <Path
              d="M0 168 L0 100 L72 64 L138 106 L214 72 L292 110 L360 76 L360 168 Z"
              fill="#1E133D"
              opacity={0.78}
            />
            <Path
              d="M0 168 L0 124 L94 94 L182 126 L268 96 L360 128 L360 168 Z"
              fill="#130C29"
              opacity={0.94}
            />
          </Svg>
        </View>

        <View style={styles.bottomRow}>
          <AppText style={styles.quote}>
            “Small steps,{'\n'}big changes.”
          </AppText>
          <View style={styles.heartBadge}>
            <Heart color="#C4B5FD" size={14} fill="#C4B5FD" />
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 168,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  gradient: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 18,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  quote: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  heartBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(124, 92, 255, 0.35)',
  },
});
