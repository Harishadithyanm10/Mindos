import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';
import type { ComponentProps } from 'react';
import { Tabs } from 'expo-router';
import {
  CalendarDays,
  CheckSquare2,
  Flame,
  Home,
  NotebookPen,
  Plus,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { QuickAddModal } from '@/components/common/QuickAddModal';
import { useThemeColors } from '@/theme/useThemeColors';

const routeIcons: Record<string, LucideIcon> = {
  index: Home,
  tasks: CheckSquare2,
  calendar: CalendarDays,
  habits: Flame,
  notes: NotebookPen,
  profile: UserRound,
};

type FloatingTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

function TabButton({
  icon: Icon,
  label,
  focused,
  onPress,
  onLongPress,
}: {
  icon: LucideIcon;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { colors, mode } = useThemeColors();
  const active = useSharedValue(focused ? 1 : 0);
  const pressed = useSharedValue(0);

  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, {
      damping: 16,
      stiffness: 240,
      reduceMotion: ReduceMotion.System,
    });
  }, [active, focused]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: (1 + active.value * 0.08) * (1 - pressed.value * 0.1) },
    ],
  }));

  const color = focused ? colors.primary : mode === 'dark' ? '#7D7A8E' : '#8E7FE8';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        pressed.value = withSpring(1, { damping: 18, stiffness: 320 });
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, { damping: 18, stiffness: 320 });
      }}
      style={styles.tabButton}
    >
      <Animated.View
        style={[
          iconStyle,
          styles.iconPill,
          focused ? { backgroundColor: colors.accentSoft } : undefined,
        ]}
      >
        <Icon
          color={color}
          size={22}
          strokeWidth={focused ? 2.4 : 1.9}
        />
      </Animated.View>
      {focused ? (
        <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
      ) : null}
    </Pressable>
  );
}

function CenterAddButton({ onPress }: { onPress: () => void }) {
  const { colors } = useThemeColors();
  const pressed = useSharedValue(0);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.08 }],
  }));

  return (
    <Animated.View style={[styles.centerSlot, animStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          pressed.value = withSpring(1, { damping: 16, stiffness: 300 });
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, { damping: 16, stiffness: 300 });
        }}
        accessibilityRole="button"
        accessibilityLabel="Add Project or Task"
        style={[
          styles.centerCircle,
          {
            backgroundColor: colors.primary,
            borderColor: colors.background,
            shadowColor: colors.primary,
          },
        ]}
      >
        <Plus color={colors.onPrimary} size={22} strokeWidth={2.6} />
      </Pressable>
    </Animated.View>
  );
}

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, mode } = useThemeColors();
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false),
    );

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const order = ['index', 'tasks', 'calendar', 'habits', 'notes', 'profile'];
  const orderedRoutes = order
    .map((name) => state.routes.find((r) => r.name === name))
    .filter((r): r is (typeof state.routes)[number] => Boolean(r));

  const leftRoutes = orderedRoutes.slice(0, 3);
  const rightRoutes = orderedRoutes.slice(3, 6);

  const renderRoute = (route: (typeof state.routes)[number]) => {
    const descriptor = descriptors[route.key];
    const label =
      typeof descriptor.options.tabBarLabel === 'string'
        ? descriptor.options.tabBarLabel
        : descriptor.options.title ?? route.name;
    const focused = state.routes[state.index]?.key === route.key;
    const Icon = routeIcons[route.name] ?? Home;

    return (
      <TabButton
        key={route.key}
        icon={Icon}
        label={label}
        focused={focused}
        onPress={() => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        }}
        onLongPress={() =>
          emitter.emit({ type: 'tabLongPress', target: route.key })
        }
      />
    );
  };

  return (
    <>
      <View
        pointerEvents="box-none"
        style={[
          styles.outerWrapper,
          keyboardVisible ? styles.hidden : undefined,
        ]}
      >
        <View
          style={[
            styles.bar,
            {
              paddingBottom: Math.max(insets.bottom, 10),
              backgroundColor:
                mode === 'dark' ? '#14131D' : '#EEE9FF',
              borderTopWidth: mode === 'dark' ? 1 : 0,
              borderTopColor: 'rgba(255, 255, 255, 0.08)',
              shadowColor: colors.primary,
            },
          ]}
        >
          {leftRoutes.map(renderRoute)}
          <CenterAddButton onPress={() => setQuickAddOpen(true)} />
          {rightRoutes.map(renderRoute)}
        </View>
      </View>

      <QuickAddModal
        visible={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  hidden: {
    display: 'none',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 8,
    paddingHorizontal: 6,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 14,
  },
  tabButton: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconPill: {
    width: 38,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 14,
    height: 3,
    borderRadius: 2,
  },
  centerSlot: {
    width: 58,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCircle: {
    marginTop: -26,
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 10,
  },
});
