import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import {
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Settings,
} from 'lucide-react-native';
import { EmptyState } from '@/components/common/EmptyState';
import { SpringPressable } from '@/components/common/SpringPressable';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { TaskItem } from '@/features/tasks/components/TaskItem';
import { useTaskStore } from '@/stores/taskStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { dateKeyFromValue, getLocalDateKey } from '@/utils/dates';

type FilterType = 'all' | 'todo' | 'in_progress' | 'completed';
type ViewMode = 'week' | 'month';

function getFiveDays(center: Date): Date[] {
  return Array.from({ length: 5 }, (_, idx) => {
    const d = new Date(center);
    d.setDate(center.getDate() - 2 + idx);
    return d;
  });
}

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

const WEEKDAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CalendarScreen() {
  const tasks = useTaskStore((state) => state.tasks);
  const addTask = useTaskStore((state) => state.addTask);
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const { colors } = useThemeColors();

  const today = useMemo(() => new Date(), []);
  const todayKey = getLocalDateKey(today);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [viewMode] = useState<ViewMode>('month');
  const [monthCursor, setMonthCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [filter, setFilter] = useState<FilterType>('all');
  const [newTitle, setNewTitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedDateObj = useMemo(
    () => new Date(`${selectedDate}T12:00:00`),
    [selectedDate],
  );

  const fiveDays = useMemo(
    () => getFiveDays(selectedDateObj),
    [selectedDateObj],
  );

  const monthGrid = useMemo(
    () => getMonthGrid(monthCursor.getFullYear(), monthCursor.getMonth()),
    [monthCursor],
  );

  const taskDatesSet = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => {
      const k = dateKeyFromValue(t.dueDate);
      if (k) set.add(k);
    });
    return set;
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    const byDate = tasks.filter((t) => {
      const due = dateKeyFromValue(t.dueDate);
      return due ? due === selectedDate : selectedDate === todayKey;
    });

    if (filter === 'completed') {
      return byDate.filter((t) => t.status === 'completed');
    }
    if (filter === 'in_progress') {
      return byDate.filter(
        (t) => t.status === 'pending' && t.priority === 'high',
      );
    }
    if (filter === 'todo') {
      return byDate.filter(
        (t) => t.status === 'pending' && t.priority !== 'high',
      );
    }
    return byDate;
  }, [filter, selectedDate, tasks, todayKey]);

  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'todo', label: 'To do' },
    { key: 'in_progress', label: 'Progress' },
    { key: 'completed', label: 'Completed' },
  ];

  const handleAddToDate = () => {
    if (!newTitle.trim()) {
      setFormError('Write a task title to schedule.');
      return;
    }
    addTask({
      title: newTitle.trim(),
      priority: 'medium',
      dueDate: selectedDate,
    });
    setNewTitle('');
    setFormError(null);
  };

  const changeMonth = (delta: number) => {
    setMonthCursor(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1),
    );
  };

  const monthTitle = monthCursor.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const selectedLabel =
    selectedDate === todayKey
      ? 'Today'
      : selectedDateObj.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        });

  return (
    <ScreenContainer>
      <Animated.View
        entering={FadeInDown.delay(30)
          .duration(400)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={styles.headerRow}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Back"
          hitSlop={10}
          style={styles.iconBtn}
        >
          <ArrowLeft color={colors.text} size={22} />
        </Pressable>
        <AppText style={styles.headerTitle}>Calendar</AppText>
        <View style={styles.headerRight}>
          <Pressable
            onPress={() => {
              setSelectedDate(todayKey);
              setMonthCursor(new Date(today.getFullYear(), today.getMonth(), 1));
            }}
            style={[
              styles.todayPill,
              {
                borderColor: colors.primary,
                backgroundColor: colors.accentSoft,
              },
            ]}
          >
            <AppText
              style={{
                color: colors.primary,
                fontSize: 11,
                fontWeight: '700',
              }}
            >
              Today
            </AppText>
          </Pressable>
          <SpringPressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Open settings"
            scaleTo={0.9}
          >
            <View
              style={[styles.gearBtn, { backgroundColor: colors.primary }]}
            >
              <Settings color={colors.onPrimary} size={17} />
            </View>
          </SpringPressable>
        </View>
      </Animated.View>

      {viewMode === 'month' ? (
        <Animated.View
          entering={FadeInDown.duration(300).springify()}
          style={[
            styles.monthCard,
            {
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              shadowColor: colors.primary,
            },
          ]}
        >
          <View style={styles.monthNav}>
            <Pressable
              onPress={() => changeMonth(-1)}
              hitSlop={10}
              style={[
                styles.navArrow,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <ChevronLeft color={colors.primary} size={18} />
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
              <ChevronRight color={colors.primary} size={18} />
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
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }
              const key = getLocalDateKey(cell);
              const isSelected = key === selectedDate;
              const isToday = key === todayKey;
              const hasTasks = taskDatesSet.has(key);

              return (
                <Pressable
                  key={key}
                  onPress={() => setSelectedDate(key)}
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
                          ? colors.onPrimary
                          : isToday
                            ? colors.primary
                            : colors.text,
                        fontSize: 13,
                        fontWeight: isSelected || isToday ? '700' : '500',
                      }}
                    >
                      {cell.getDate()}
                    </AppText>
                  </View>
                  <View
                    style={[
                      styles.taskDot,
                      {
                        backgroundColor: hasTasks
                          ? isSelected
                            ? colors.primary
                            : colors.secondary
                          : 'transparent',
                      },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      ) : (
        <Animated.View
          entering={FadeInDown.duration(300).springify()}
          style={styles.dateStrip}
        >
          {fiveDays.map((date) => {
            const key = getLocalDateKey(date);
            const selected = key === selectedDate;
            return (
              <SpringPressable
                key={key}
                onPress={() => setSelectedDate(key)}
                scaleTo={0.93}
                style={styles.dateCardFlex}
              >
                <View
                  style={[
                    styles.dateCard,
                    {
                      backgroundColor: selected
                        ? colors.primary
                        : colors.surface,
                      shadowColor: colors.primary,
                      shadowOpacity: selected ? 0.3 : 0.05,
                    },
                  ]}
                >
                  <AppText
                    style={{
                      color: selected
                        ? 'rgba(255,255,255,0.85)'
                        : colors.muted,
                      fontSize: 11,
                      fontWeight: '500',
                    }}
                  >
                    {date.toLocaleDateString(undefined, { month: 'short' })}
                  </AppText>
                  <AppText
                    style={{
                      color: selected ? '#FFFFFF' : colors.text,
                      fontSize: 19,
                      fontWeight: '700',
                      marginVertical: 3,
                    }}
                  >
                    {date.getDate()}
                  </AppText>
                  <AppText
                    style={{
                      color: selected
                        ? 'rgba(255,255,255,0.85)'
                        : colors.muted,
                      fontSize: 11,
                      fontWeight: '500',
                    }}
                  >
                    {date.toLocaleDateString(undefined, { weekday: 'short' })}
                  </AppText>
                </View>
              </SpringPressable>
            );
          })}
        </Animated.View>
      )}

      <View
        style={[
          styles.addBar,
          {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: colors.primary,
          },
        ]}
      >
        <Plus color={colors.primary} size={18} />
        <TextInput
          value={newTitle}
          onChangeText={(value) => {
            setNewTitle(value);
            setFormError(null);
          }}
          onSubmitEditing={handleAddToDate}
          placeholder={`Add task for ${selectedLabel}...`}
          placeholderTextColor={colors.muted}
          returnKeyType="done"
          style={[styles.addInput, { color: colors.text }]}
        />
        <SpringPressable
          onPress={handleAddToDate}
          accessibilityLabel="Schedule task"
          scaleTo={0.9}
        >
          <View style={[styles.sendBtn, { backgroundColor: colors.secondary }]}>
            <ArrowUp color="#FFFFFF" size={15} strokeWidth={2.5} />
          </View>
        </SpringPressable>
      </View>
      {formError ? (
        <AppText tone="danger" style={styles.errorText}>
          {formError}
        </AppText>
      ) : null}

      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {filters.map((item) => {
            const active = filter === item.key;
            return (
              <SpringPressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                scaleTo={0.94}
              >
                <View
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.surface,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <AppText
                    style={{
                      color: active ? colors.onPrimary : colors.muted,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {item.label}
                  </AppText>
                </View>
              </SpringPressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.listSection}>
        {visibleTasks.length > 0 ? (
          visibleTasks.map((item, index) => (
            <TaskItem
              key={item.id}
              task={item}
              card
              onToggle={() => toggleTask(item.id)}
              onDelete={() => deleteTask(item.id)}
              onOpen={() =>
                router.push({ pathname: '/tasks/[id]', params: { id: item.id } })
              }
              index={index}
            />
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon={CalendarDays}
              title={`Nothing on ${selectedLabel}`}
              description="Use the input above to schedule a task for this date."
            />
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayPill: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  gearBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCard: {
    marginTop: 12,
    borderRadius: 20,
    padding: 14,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navArrow: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 15,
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
  taskDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  dateStrip: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  dateCardFlex: {
    flex: 1,
  },
  dateCard: {
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 3,
  },
  addBar: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 44,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  addInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    height: '100%',
  },
  sendBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: 4,
    fontSize: 12,
  },
  filterWrap: {
    marginTop: 12,
    marginBottom: 10,
  },
  filterScroll: {
    gap: 8,
    paddingRight: 8,
  },
  filterPill: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  listSection: {
    paddingBottom: 16,
  },
  emptyWrap: {
    paddingVertical: 16,
  },
});
