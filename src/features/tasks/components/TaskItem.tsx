import { Pressable, StyleSheet, View } from 'react-native';
import {
  BookOpen,
  Briefcase,
  Clock,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';
import { SpringPressable } from '@/components/common/SpringPressable';
import { AppText } from '@/components/ui/AppText';
import { Task } from '../types/task.types';
import { useThemeColors } from '@/theme/useThemeColors';

interface TaskItemProps {
  task: Task;
  onToggle: () => void;
  onDelete?: () => void;
  compact?: boolean;
  showDivider?: boolean;
  index?: number;
  onOpen?: () => void;
  card?: boolean;
}

function formatDueDate(value?: string): string {
  if (!value) return '10:00 AM';

  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const date = new Date(
      Number(dateOnly[1]),
      Number(dateOnly[2]) - 1,
      Number(dateOnly[3]),
    );
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return value.includes('T')
    ? date.toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      })
    : date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
}

export function TaskItem({
  task,
  onToggle,
  onDelete,
  index = 0,
  onOpen,
}: TaskItemProps) {
  const { colors } = useThemeColors();
  const completed = task.status === 'completed';

  const groupMeta = {
    high: {
      label: task.description || 'Office Project',
      bg: '#FFE4F2',
      color: '#F478B8',
      Icon: Briefcase,
    },
    medium: {
      label: task.description || 'Personal Project',
      bg: '#EDE8FF',
      color: '#9260F4',
      Icon: UserRound,
    },
    low: {
      label: task.description || 'Daily Study',
      bg: '#FFE6D4',
      color: '#FF9142',
      Icon: BookOpen,
    },
  }[task.priority];

  const statusMeta = completed
    ? { label: 'Done', bg: '#EDE8FF', color: '#5F33E1' }
    : task.priority === 'high'
      ? { label: 'Progress', bg: '#FFE6D4', color: '#FF7D53' }
      : { label: 'To-do', bg: '#E7F3FF', color: '#0087FF' };

  const GroupIcon = groupMeta.Icon;

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index * 40, 180))
        .duration(340)
        .springify()
        .reduceMotion(ReduceMotion.System)}
      layout={LinearTransition.springify().reduceMotion(ReduceMotion.System)}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          shadowColor: colors.primary,
        },
      ]}
    >
      <Pressable
        onPress={onOpen ?? onToggle}
        accessibilityRole="button"
        accessibilityLabel={`Open ${task.title}`}
      >
        <View style={styles.topRow}>
          <AppText tone="muted" style={styles.subtitle} numberOfLines={1}>
            {groupMeta.label}
          </AppText>
          <View style={[styles.iconBadge, { backgroundColor: groupMeta.bg }]}>
            <GroupIcon color={groupMeta.color} size={13} />
          </View>
        </View>

        <View style={styles.midRow}>
          <AppText
            numberOfLines={1}
            style={[
              styles.title,
              completed ? styles.titleDone : undefined,
            ]}
          >
            {task.title}
          </AppText>
          {onDelete ? (
            <Pressable
              onPress={onDelete}
              hitSlop={8}
              accessibilityLabel={`Delete ${task.title}`}
              style={styles.deleteBtn}
            >
              <Trash2 size={14} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.timeCluster}>
            <Clock size={13} color={colors.primary} />
            <AppText style={[styles.timeText, { color: colors.primary }]}>
              {formatDueDate(task.dueDate)}
            </AppText>
          </View>

          <SpringPressable
            onPress={onToggle}
            scaleTo={0.92}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: completed }}
          >
            <View
              style={[
                styles.statusPill,
                { backgroundColor: statusMeta.bg },
              ]}
            >
              <AppText
                style={[styles.statusText, { color: statusMeta.color }]}
              >
                {statusMeta.label}
              </AppText>
            </View>
          </SpringPressable>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subtitle: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
  },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  midRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  titleDone: {
    textDecorationLine: 'line-through',
    opacity: 0.55,
  },
  deleteBtn: {
    padding: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  timeCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
