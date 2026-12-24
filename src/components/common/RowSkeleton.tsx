import { View } from 'react-native';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { useThemeColors } from '@/theme/useThemeColors';

interface RowSkeletonProps {
  rows?: number;
  /** Render inside a bordered card, matching grouped list cards. */
  grouped?: boolean;
  label?: string;
}

/** Skeleton shaped like a list row: leading box, title line, short meta line. */
export function RowSkeleton({
  rows = 3,
  grouped = true,
  label = 'Loading',
}: RowSkeletonProps) {
  const { colors } = useThemeColors();

  return (
    <SkeletonGroup
      label={label}
      style={
        grouped
          ? {
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              borderRadius: 12,
              overflow: 'hidden',
            }
          : undefined
      }
    >
      {Array.from({ length: rows }, (_, index) => (
        <View
          key={index}
          className="flex-row items-center gap-3 px-4"
          style={{
            height: 60,
            borderBottomWidth: grouped && index < rows - 1 ? 1 : 0,
            borderBottomColor: colors.border,
          }}
        >
          <Skeleton width={20} height={20} radius={6} />
          <View className="flex-1 gap-2">
            <Skeleton width={index % 2 === 0 ? '62%' : '48%'} height={13} />
            <Skeleton width="30%" height={10} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
}
