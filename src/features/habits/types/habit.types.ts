export type HabitFrequencyType = 'daily' | 'weekdays' | 'custom';

export interface HabitFrequency {
  type: HabitFrequencyType;
  weekdays: number[];
  intervalWeeks?: number;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  color: string;
  frequency: HabitFrequency;
  target?: number;
  reminderTime?: string;
  startDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  completedDates: string[];
}

export interface HabitInput {
  name: string;
  description?: string;
  icon: string;
  category: string;
  color: string;
  frequency: HabitFrequency;
  target?: number;
  reminderTime?: string;
  startDate: string;
  isActive?: boolean;
}

export interface HabitCompletion {
  date: string;
  completedAt: string;
  value?: number;
}

export interface HabitStatistics {
  currentStreak: number;
  longestStreak: number;
  weeklyCompleted: number;
  weeklyScheduled: number;
  weeklyCompletionPercent: number;
}
