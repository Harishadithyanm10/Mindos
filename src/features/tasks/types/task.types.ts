export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskStatus = 'pending' | 'completed';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  category: string;
  status: TaskStatus;
  dueDate?: string;
  dueTime?: string;
  reminder: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  category?: string;
  status?: TaskStatus;
  dueDate?: string | null;
  dueTime?: string | null;
  reminder?: boolean;
}

export type UpdateTaskInput = Partial<CreateTaskInput>;

export type TaskFilter = 'all' | 'today' | 'upcoming' | 'completed';