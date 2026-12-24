import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { MoreHorizontal } from 'lucide-react-native';
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SpringPressable } from '@/components/common/SpringPressable';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface DailyProgressCardProps {
  completed: number;
  total: number;
  onPress?: () => void;
}

export function DailyProgressCard({
  completed,
  total,
  onPress,
}: DailyProgressCardProps) {
  const { colors, mode } = useThemeColors();
  const size = 78;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? Math.min(completed / total, 1) : 0;
  const percentage = total > 0 ? Math.round(progress * 100) : 0;
  const animatedProgress = useSharedValue(progress);

  useEffect(() => {
    animatedProgress.value = withSpring(progress, {
      damping: 18,
      stiffness: 120,
      reduceMotion: ReduceMotion.System,
    });
  }, [animatedProgress, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animatedProgress.value),
  }));

  const gradientColors: [string, string, string] =
    mode === 'dark'
      ? ['#9E82F6', '#D5B58B', '#F5C542']
      : ['#7E5BFF', '#6B46F0', '#5F33E1'];

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.card,
        {
          shadowColor: colors.primary,
        },
      ]}
    >
      <View style={styles.leftCol}>
        <AppText style={styles.headline}>
          {total === 0
            ? "Plan your day's\ntasks!"
            : percentage >= 80
              ? "Your today's task\nalmost done!"
              : "Keep going with\ntoday's tasks!"}
        </AppText>

        <SpringPressable
          onPress={onPress ?? (() => {})}
          scaleTo={0.94}
          accessibilityLabel="View Task"
          style={styles.btnWrap}
        >
          <View style={styles.viewBtn}>
            <AppText
              style={[
                styles.viewBtnText,
                { color: mode === 'dark' ? '#14121D' : colors.primary },
              ]}
            >
              View Task
            </AppText>
          </View>
        </SpringPressable>
      </View>

      <View style={styles.rightCol}>
        <View style={[styles.ringBox, { width: size, height: size }]}>
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.28)"
              strokeWidth={strokeWidth}
            />
            <AnimatedCircle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              animatedProps={animatedProps}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          </Svg>
          <View style={styles.ringCenter}>
            <AppText style={styles.pctText}>{percentage}%</AppText>
          </View>
        </View>
      </View>

      <Pressable
        onPress={onPress}
        hitSlop={10}
        style={styles.morePill}
        accessibilityLabel="More options"
      >
        <MoreHorizontal color="#FFFFFF" size={16} />
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 8,
  },
  leftCol: {
    flex: 1,
    paddingRight: 12,
  },
  headline: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  btnWrap: {
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  viewBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rightCol: {
    marginRight: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  morePill: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 26,
    height: 22,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
