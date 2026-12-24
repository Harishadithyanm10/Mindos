import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useThemeColors } from '@/theme/useThemeColors';

interface AnimatedProgressBarProps {
  progress: number;
  color?: string;
  /** Kept for call-site compatibility; the bar is a single solid colour. */
  secondaryColor?: string;
  height?: number;
}

export function AnimatedProgressBar({
  progress,
  color,
  height = 6,
}: AnimatedProgressBarProps) {
  const { colors } = useThemeColors();
  const progressValue = useSharedValue(0);
  const normalizedProgress = Math.max(0, Math.min(1, progress));

  useEffect(() => {
    progressValue.value = withTiming(normalizedProgress, {
      duration: 280,
      reduceMotion: ReduceMotion.System,
    });
  }, [normalizedProgress, progressValue]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${progressValue.value * 100}%`,
  }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(normalizedProgress * 100) }}
      className="overflow-hidden rounded-full"
      style={{ height, backgroundColor: colors.hover }}
    >
      <Animated.View
        className="h-full rounded-full"
        style={[{ backgroundColor: color ?? colors.primary }, animatedStyle]}
      />
    </View>
  );
}
