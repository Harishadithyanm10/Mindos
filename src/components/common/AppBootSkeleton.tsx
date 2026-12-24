import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '@/components/common/AmbientBackground';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * Full-screen placeholder shown while the session is restored. It mirrors the
 * real home layout (header, hero card, stat tiles, list) so the app appears to
 * fill in rather than jump from a splash to content.
 */
export function AppBootSkeleton() {
  const { colors } = useThemeColors();
  const card = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
  } as const;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={['top', 'left', 'right']}
    >
      <AmbientBackground />
      <SkeletonGroup label="Loading MindOS" style={{ flex: 1 }}>
        <View
          style={{ width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16, gap: 16 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 8 }}>
              <Skeleton width="58%" height={24} radius={8} />
              <Skeleton width="34%" height={12} />
            </View>
            <Skeleton width={40} height={40} radius={20} />
          </View>

          <View style={[card, { height: 148, padding: 18, gap: 14 }]}>
            <Skeleton width="40%" height={14} />
            <Skeleton width="62%" height={30} radius={8} />
            <Skeleton width="100%" height={8} radius={4} />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            {[0, 1, 2].map((item) => (
              <View key={item} style={[card, { flex: 1, height: 84, padding: 14, gap: 12 }]}>
                <Skeleton width="55%" height={11} />
                <Skeleton width="35%" height={22} radius={6} />
              </View>
            ))}
          </View>

          <View style={[card, { overflow: 'hidden' }]}>
            {[0, 1, 2].map((item) => (
              <View
                key={item}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  height: 64,
                  paddingHorizontal: 16,
                  borderBottomWidth: item < 2 ? 1 : 0,
                  borderBottomColor: colors.border,
                }}
              >
                <Skeleton width={22} height={22} radius={7} />
                <View style={{ flex: 1, gap: 8 }}>
                  <Skeleton width={item === 1 ? '46%' : '64%'} height={13} />
                  <Skeleton width="28%" height={10} />
                </View>
              </View>
            ))}
          </View>
        </View>
      </SkeletonGroup>
    </SafeAreaView>
  );
}
