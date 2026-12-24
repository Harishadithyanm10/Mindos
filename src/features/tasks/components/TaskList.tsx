import { FlatList, View } from 'react-native';
import { ListTodo } from 'lucide-react-native';
import { Task } from '../types/task.types';
import { TaskItem } from './TaskItem';
import { EmptyState } from '@/components/common/EmptyState';

interface TaskListProps {
  tasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onSelect?: (id: string) => void;
}

export function TaskList({
  tasks,
  onToggle,
  onDelete,
  onSelect,
}: TaskListProps) {
  return (
    <FlatList
      data={tasks}
      style={{ flex: 1 }}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: 8 }}
      renderItem={({ item, index }) => (
        <TaskItem
          task={item}
          onToggle={() => onToggle(item.id)}
          onDelete={() => onDelete(item.id)}
          onOpen={onSelect ? () => onSelect(item.id) : undefined}
          showDivider={index < tasks.length - 1}
        />
      )}
      ListEmptyComponent={
        <View className="items-center py-12">
          <EmptyState
            icon={ListTodo}
            title="Nothing on your list"
            description="Add a task when you are ready to focus on something."
          />
        </View>
      }
    />
  );
}