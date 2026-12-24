export type FocusSessionType = 'focus' | 'shortBreak' | 'longBreak';
export type FocusSessionStatus =
  | 'running'
  | 'paused'
  | 'completed'
  | 'abandoned';

export interface FocusSession {
  id: string;
  type: FocusSessionType;
  duration: number;
  actualDuration: number;
  startedAt: string;
  completedAt: string | null;
  status: FocusSessionStatus;
  relatedTaskId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveFocusSession {
  id: string;
  userId: string;
  type: FocusSessionType;
  duration: number;
  remainingSeconds: number;
  startedAt: string;
  endsAt: number | null;
  pausedDuration: number;
  status: 'running' | 'paused';
  relatedTaskId: string | null;
}

export interface FocusStatistics {
  todayDuration: number;
  weekDuration: number;
  completedSessions: number;
  todaySessions: number;
}
