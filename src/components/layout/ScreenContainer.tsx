import { PropsWithChildren, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PastelMeshBackdrop } from '@/components/common/PastelMeshBackdrop';
import { useThemeColors } from '@/theme/useThemeColors';

interface ScreenContainerProps extends PropsWithChildren {
  scrollable?: boolean;
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
  className?: string;
  contentClassName?: string;
  contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
  style?: StyleProp<ViewStyle>;
  backdrop?: ReactNode;
}

export function ScreenContainer({
  children,
  scrollable = true,
  edges = ['top', 'left', 'right'],
  contentContainerStyle,
  style,
  backdrop,
}: ScreenContainerProps) {
  const { colors } = useThemeColors();

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.safeArea, { backgroundColor: colors.background }, style]}
    >
      {backdrop ?? <PastelMeshBackdrop />}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scrollable ? (
          <ScrollView
            style={styles.flex}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              contentContainerStyle,
            ]}
          >
            <View style={styles.innerGap}>
              {children}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.nonScrollable}>
            {children}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 112,
  },
  innerGap: {
    flex: 1,
    gap: 18,
  },
  nonScrollable: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 88,
  },
});
