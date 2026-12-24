import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  UserRound,
} from 'lucide-react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { PastelMeshBackdrop } from '@/components/common/PastelMeshBackdrop';
import { AppText } from '@/components/ui/AppText';
import type { TaskPriority } from '@/features/tasks/types/task.types';
import { useTaskStore } from '@/stores/taskStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { getLocalDateKey } from '@/utils/dates';

interface QuickAddModalProps {
  visible: boolean;
  onClose: () => void;
}

const GROUPS = [
  {
    key: 'Work',
    subtitle: 'Office Project • High priority',
    icon: Briefcase,
    bg: '#FFE4F2',
    color: '#F478B8',
    priority: 'high' as TaskPriority,
  },
  {
    key: 'Personal',
    subtitle: 'Personal Project • Medium priority',
    icon: UserRound,
    bg: '#EDE8FF',
    color: '#9260F4',
    priority: 'medium' as TaskPriority,
  },
  {
    key: 'Daily Study',
    subtitle: 'Study & Growth • Low priority',
    icon: BookOpen,
    bg: '#FFE6D4',
    color: '#FF9142',
    priority: 'low' as TaskPriority,
  },
];

const WEEKDAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function getMonthGrid(year: number, month: number): (Date | null)[] {
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from(
    { length: startWeekday },
    () => null,
  );
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function formatReadableDate(dateKey: string | undefined, todayKey: string): string {
  if (!dateKey) return 'No due date';
  const date = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  const formatted = date.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return dateKey === todayKey ? `Today • ${formatted}` : formatted;
}

export function QuickAddModal({ visible, onClose }: QuickAddModalProps) {
  const { colors } = useThemeColors();
  const addTask = useTaskStore((state) => state.addTask);

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getLocalDateKey(today), [today]);

  const [groupIndex, setGroupIndex] = useState(0);
  const [groupOpen, setGroupOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | undefined>(todayKey);
  const [dateOpen, setDateOpen] = useState(false);
  const [monthCursor, setMonthCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const activeGroup = GROUPS[groupIndex];
  const GroupIcon = activeGroup.icon;

  const monthGrid = useMemo(
    () => getMonthGrid(monthCursor.getFullYear(), monthCursor.getMonth()),
    [monthCursor],
  );

  const monthTitle = monthCursor.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const changeMonth = (delta: number) => {
    setMonthCursor(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1),
    );
  };

  const handleCreate = () => {
    if (!title.trim()) {
      setError('Enter a project or task name first.');
      return;
    }

    addTask({
      title: title.trim(),
      description: description.trim() || activeGroup.key,
      priority: activeGroup.priority,
      dueDate: selectedDate,
    });

    setTitle('');
    setDescription('');
    setGroupOpen(false);
    setDateOpen(false);
    setError(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <PastelMeshBackdrop />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              entering={FadeInDown.duration(300)
                .springify()
                .reduceMotion(ReduceMotion.System)}
              style={styles.headerRow}
            >
              <Pressable
                onPress={onClose}
                accessibilityLabel="Back"
                hitSlop={10}
                style={styles.iconBtn}
              >
                <ArrowLeft color={colors.text} size={22} />
              </Pressable>
              <AppText style={styles.headerTitle}>Add Project</AppText>
              <View style={styles.bellWrap}>
                <Bell color={colors.text} size={20} />
                <View
                  style={[styles.bellDot, { backgroundColor: colors.primary }]}
                />
              </View>
            </Animated.View>

            <View
              style={[
                styles.whiteCard,
                {
                  backgroundColor: colors.surface,
                  shadowColor: colors.primary,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  setGroupOpen((v) => !v);
                  setDateOpen(false);
                }}
                style={styles.groupRow}
                accessibilityRole="button"
                accessibilityLabel="Select task group"
              >
                <View
                  style={[
                    styles.groupIconBox,
                    { backgroundColor: activeGroup.bg },
                  ]}
                >
                  <GroupIcon color={activeGroup.color} size={18} />
                </View>
                <View style={styles.flex}>
                  <AppText tone="muted" style={styles.fieldLabel}>
                    Task Group
                  </AppText>
                  <AppText style={styles.fieldValue}>{activeGroup.key}</AppText>
                </View>
                {groupOpen ? (
                  <ChevronUp color={colors.primary} size={18} />
                ) : (
                  <ChevronDown color={colors.text} size={18} />
                )}
              </Pressable>

              {groupOpen ? (
                <View
                  style={[
                    styles.dropdownList,
                    { borderTopColor: colors.border },
                  ]}
                >
                  {GROUPS.map((grp, idx) => {
                    const Icon = grp.icon;
                    const selected = idx === groupIndex;
                    return (
                      <Pressable
                        key={grp.key}
                        onPress={() => {
                          setGroupIndex(idx);
                          setGroupOpen(false);
                        }}
                        style={[
                          styles.dropdownItem,
                          selected
                            ? { backgroundColor: colors.accentSoft }
                            : undefined,
                        ]}
                      >
                        <View
                          style={[
                            styles.miniIconBox,
                            { backgroundColor: grp.bg },
                          ]}
                        >
                          <Icon color={grp.color} size={15} />
                        </View>
                        <View style={styles.flex}>
                          <AppText style={styles.dropdownTitle}>
                            {grp.key}
                          </AppText>
                          <AppText tone="muted" style={styles.dropdownSub}>
                            {grp.subtitle}
                          </AppText>
                        </View>
                        {selected ? (
                          <Check color={colors.primary} size={16} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            <View
              style={[
                styles.whiteCard,
                {
                  backgroundColor: colors.surface,
                  shadowColor: colors.primary,
                },
              ]}
            >
              <AppText tone="muted" style={styles.fieldLabel}>
                Project Name
              </AppText>
              <TextInput
                autoFocus
                value={title}
                onChangeText={(value) => {
                  setTitle(value);
                  setError(null);
                }}
                placeholder="Grocery Shopping App"
                placeholderTextColor={colors.muted}
                style={[styles.textInput, { color: colors.text }]}
              />
            </View>

            <View
              style={[
                styles.whiteCard,
                {
                  backgroundColor: colors.surface,
                  shadowColor: colors.primary,
                },
              ]}
            >
              <AppText tone="muted" style={styles.fieldLabel}>
                Description
              </AppText>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Write a short description for your task or project..."
                placeholderTextColor={colors.muted}
                multiline
                textAlignVertical="top"
                style={[styles.multilineInput, { color: colors.text }]}
              />
            </View>

            <View
              style={[
                styles.whiteCard,
                {
                  backgroundColor: colors.surface,
                  shadowColor: colors.primary,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  setDateOpen((v) => !v);
                  setGroupOpen(false);
                }}
                style={styles.groupRow}
                accessibilityRole="button"
                accessibilityLabel="Select schedule date"
              >
                <View
                  style={[
                    styles.groupIconBox,
                    { backgroundColor: colors.accentSoft },
                  ]}
                >
                  <Calendar color={colors.primary} size={18} />
                </View>
                <View style={styles.flex}>
                  <AppText tone="muted" style={styles.fieldLabel}>
                    Schedule Date
                  </AppText>
                  <AppText style={styles.fieldValue}>
                    {formatReadableDate(selectedDate, todayKey)}
                  </AppText>
                </View>
                {dateOpen ? (
                  <ChevronUp color={colors.primary} size={18} />
                ) : (
                  <ChevronDown color={colors.text} size={18} />
                )}
              </Pressable>

              {dateOpen ? (
                <View
                  style={[
                    styles.calendarDrawer,
                    { borderTopColor: colors.border },
                  ]}
                >
                  <View style={styles.calQuickRow}>
                    <Pressable
                      onPress={() => {
                        setSelectedDate(todayKey);
                        setMonthCursor(
                          new Date(today.getFullYear(), today.getMonth(), 1),
                        );
                        setDateOpen(false);
                      }}
                      style={[
                        styles.quickChip,
                        {
                          backgroundColor:
                            selectedDate === todayKey
                              ? colors.primary
                              : colors.accentSoft,
                        },
                      ]}
                    >
                      <AppText
                        style={{
                          color:
                            selectedDate === todayKey
                              ? '#FFFFFF'
                              : colors.primary,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        Today
                      </AppText>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setSelectedDate(undefined);
                        setDateOpen(false);
                      }}
                      style={[
                        styles.quickChip,
                        {
                          backgroundColor:
                            selectedDate === undefined
                              ? colors.primary
                              : colors.accentSoft,
                        },
                      ]}
                    >
                      <AppText
                        style={{
                          color:
                            selectedDate === undefined
                              ? '#FFFFFF'
                              : colors.primary,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        No due date
                      </AppText>
                    </Pressable>
                  </View>

                  <View style={styles.monthNav}>
                    <Pressable
                      onPress={() => changeMonth(-1)}
                      hitSlop={10}
                      style={[
                        styles.navArrow,
                        { backgroundColor: colors.accentSoft },
                      ]}
                    >
                      <ChevronLeft color={colors.primary} size={16} />
                    </Pressable>
                    <AppText style={styles.monthTitle}>{monthTitle}</AppText>
                    <Pressable
                      onPress={() => changeMonth(1)}
                      hitSlop={10}
                      style={[
                        styles.navArrow,
                        { backgroundColor: colors.accentSoft },
                      ]}
                    >
                      <ChevronRight color={colors.primary} size={16} />
                    </Pressable>
                  </View>

                  <View style={styles.weekdayRow}>
                    {WEEKDAY_HEADERS.map((d, idx) => (
                      <View key={idx} style={styles.weekdayCell}>
                        <AppText tone="muted" style={styles.weekdayText}>
                          {d}
                        </AppText>
                      </View>
                    ))}
                  </View>

                  <View style={styles.gridWrap}>
                    {monthGrid.map((cell, idx) => {
                      if (!cell) {
                        return (
                          <View key={`empty-${idx}`} style={styles.dayCell} />
                        );
                      }
                      const key = getLocalDateKey(cell);
                      const isSelected = key === selectedDate;
                      const isToday = key === todayKey;

                      return (
                        <Pressable
                          key={key}
                          onPress={() => {
                            setSelectedDate(key);
                            setDateOpen(false);
                          }}
                          style={styles.dayCell}
                        >
                          <View
                            style={[
                              styles.dayCircle,
                              isSelected
                                ? { backgroundColor: colors.primary }
                                : isToday
                                  ? {
                                      borderWidth: 1.5,
                                      borderColor: colors.primary,
                                    }
                                  : undefined,
                            ]}
                          >
                            <AppText
                              style={{
                                color: isSelected
                                  ? '#FFFFFF'
                                  : isToday
                                    ? colors.primary
                                    : colors.text,
                                fontSize: 13,
                                fontWeight:
                                  isSelected || isToday ? '700' : '500',
                              }}
                            >
                              {cell.getDate()}
                            </AppText>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>

            {error ? (
              <AppText tone="danger" style={styles.errorText}>
                {error}
              </AppText>
            ) : null}

            <Pressable
              onPress={handleCreate}
              style={[
                styles.submitBtn,
                {
                  backgroundColor: colors.primary,
                  shadowColor: colors.primary,
                },
              ]}
            >
              <AppText style={styles.submitText}>Add Project</AppText>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 36,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  bellWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 6,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  whiteCard: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  groupIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownList: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 4,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
  },
  dropdownTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  dropdownSub: {
    fontSize: 11,
    marginTop: 1,
  },
  calendarDrawer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  calQuickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  quickChip: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navArrow: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayCell: {
    width: '14.285%',
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 11,
    fontWeight: '600',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    alignItems: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  fieldValue: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  textInput: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 6,
    paddingVertical: 4,
  },
  multilineInput: {
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
    minHeight: 84,
  },
  errorText: {
    fontSize: 12,
    textAlign: 'center',
  },
  submitBtn: {
    marginTop: 12,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 6,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
