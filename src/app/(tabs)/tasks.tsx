import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, ListTodo, Search, Settings, X } from 'lucide-react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { EmptyState } from '@/components/common/EmptyState';
import { SpringPressable } from '@/components/common/SpringPressable';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppText } from '@/components/ui/AppText';
import { TaskItem } from '@/features/tasks/components/TaskItem';
import { useTaskStore } from '@/stores/taskStore';
import { useThemeColors } from '@/theme/useThemeColors';

type FilterType = 'all' | 'todo' | 'in_progress' | 'completed';

export default function TasksScreen() {
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');

  const tasks = useTaskStore((state) => state.tasks);
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const { colors } = useThemeColors();

  const visibleTasks = useMemo(() => {
    const byStatus =
      filter === 'completed'
        ? tasks.filter((t) => t.status === 'completed')
        : filter === 'in_progress'
          ? tasks.filter((t) => t.status === 'pending' && t.priority === 'high')
          : filter === 'todo'
            ? tasks.filter(
                (t) => t.status === 'pending' && t.priority !== 'high',
              )
            : tasks;

    const query = search.trim().toLowerCase();
    if (!query) return byStatus;
    return byStatus.filter((t) => t.title.toLowerCase().includes(query));
  }, [filter, search, tasks]);

  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'todo', label: 'To do' },
    { key: 'in_progress', label: 'Progress' },
    { key: 'completed', label: 'Completed' },
  ];

  return (
    <ScreenContainer scrollable={false}>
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
        <AppText style={styles.headerTitle}>All Tasks</AppText>
        <SpringPressable
          onPress={() => router.push('/settings')}
          accessibilityLabel="Open settings"
          scaleTo={0.9}
        >
          <View
            style={[
              styles.gearBtn,
              { backgroundColor: colors.primary },
            ]}
          >
            <Settings color={colors.onPrimary} size={18} />
          </View>
        </SpringPressable>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(70)
          .duration(400)
          .springify()
          .reduceMotion(ReduceMotion.System)}
        style={[
          styles.searchBar,
          {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: colors.primary,
          },
        ]}
      >
        <Search color={colors.muted} size={17} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search tasks..."
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search tasks"
          style={[styles.searchInput, { color: colors.text }]}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <X color={colors.muted} size={16} />
          </Pressable>
        ) : null}
      </Animated.View>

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
                      fontSize: 13,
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

      <FlatList
        data={visibleTasks}
        keyExtractor={(item) => item.id}
        style={styles.list}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => (
          <TaskItem
            task={item}
            card
            onToggle={() => toggleTask(item.id)}
            onDelete={() => deleteTask(item.id)}
            onOpen={() =>
              router.push({ pathname: '/tasks/[id]', params: { id: item.id } })
            }
            index={index}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <EmptyState
              icon={ListTodo}
              title="No tasks yet"
              description="Tap the yellow + button below to add a project or task."
            />
          </View>
        }
      />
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
  gearBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    height: '100%',
  },
  filterWrap: {
    marginTop: 14,
    marginBottom: 14,
  },
  filterScroll: {
    gap: 10,
    paddingRight: 8,
  },
  filterPill: {
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyWrap: {
    paddingVertical: 28,
  },
});
