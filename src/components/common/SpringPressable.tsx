import { PropsWithChildren } from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

interface SpringPressableProps extends PropsWithChildren {
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'tab' | 'checkbox' | 'radio' | 'link';
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean };
  disabled?: boolean;
  scaleTo?: number;
  className?: string;
  containerClassName?: string;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
}

const SPRING_CONFIG = {
  damping: 18,
  stiffness: 320,
  mass: 0.7,
  reduceMotion: ReduceMotion.System,
};

export function SpringPressable({
  children,
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
  disabled = false,
  scaleTo = 0.98,
  className,
  containerClassName,
  style,
  hitSlop,
}: SpringPressableProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: 1 - pressed.value * (1 - scaleTo),
      },
    ],
    opacity: 1 - pressed.value * 0.08,
  }));

  return (
    <Animated.View style={[animatedStyle, style]} className={containerClassName}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        hitSlop={hitSlop}
        onPressIn={() => {
          pressed.value = withSpring(1, SPRING_CONFIG);
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, SPRING_CONFIG);
        }}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
        className={className}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
