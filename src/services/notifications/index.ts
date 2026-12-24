import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { addDaysToDateKey, isHabitScheduledOn } from '@/features/habits/utils/habitDates';
import type { Habit } from '@/features/habits/types/habit.types';
import type { CalendarEvent } from '@/features/calendar/types/event.types';
import type { JobApplication } from '@/features/career/types/application.types';
import type { Task } from '@/features/tasks/types/task.types';
import type { ReminderPreferences } from '@/stores/settingsStore';
import { getLocalDateKey } from '@/utils/dates';

export type NotificationTarget =
  | { kind: 'task'; id: string }
  | { kind: 'habit' }
  | { kind: 'event' }
  | { kind: 'focus' }
  | { kind: 'career'; id: string };

export interface ReminderSyncInput {
  uid: string;
  preferences: ReminderPreferences;
  tasks: Task[];
  habits: Habit[];
  events: CalendarEvent[];
  applications: JobApplication[];
  activeFocusSession: {
    id: string;
    status: 'running' | 'paused';
    endsAt: number | null;
  } | null;
}

interface DesiredReminder {
  key: string;
  title: string;
  body: string;
  fireAt: number;
  target: NotificationTarget;
}

interface ManagedNotificationData extends Record<string, unknown> {
  mindos: true;
  key: string;
  userId: string;
  fireAt: number;
  target: NotificationTarget;
}

let syncPromise: Promise<void> = Promise.resolve();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function getReminderPermissionStatus(): Promise<
  'granted' | 'denied' | 'undetermined'
> {
  if (Platform.OS === 'web') return 'denied';
  const permissions = await Notifications.getPermissionsAsync();
  if (permissions.granted) return 'granted';
  return permissions.status === 'denied' ? 'denied' : 'undetermined';
}

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'MindOS reminders',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#9B87FF',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  const result = current.granted
    ? current
    : await Notifications.requestPermissionsAsync();
  return result.granted;
}

function localDateTime(dateKey: string, time: string): Date | null {
  const dateParts = dateKey.split('-').map(Number);
  const timeParts = time.split(':').map(Number);
  if (dateParts.length !== 3 || timeParts.length !== 2) return null;
  const [year, month, day] = dateParts;
  const [hour, minute] = timeParts;
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute
    ? date
    : null;
}

function buildDesiredReminders(input: ReminderSyncInput): DesiredReminder[] {
  const desired: DesiredReminder[] = [];
  const today = getLocalDateKey(new Date());
  const now = Date.now();
  const add = (
    key: string,
    title: string,
    body: string,
    date: string,
    time: string,
    target: NotificationTarget,
  ) => {
    const fireAt = localDateTime(date, time)?.getTime();
    if (fireAt && fireAt > now) {
      desired.push({ key, title, body, fireAt, target });
    }
  };

  if (input.preferences.tasks) {
    for (const task of input.tasks) {
      if (task.status !== 'pending' || !task.reminder || !task.dueDate) continue;
      add(
        `task:${task.id}`,
        task.title,
        'A task you planned is coming up.',
        task.dueDate,
        task.dueTime ?? '09:00',
        { kind: 'task', id: task.id },
      );
    }
  }

  if (input.preferences.habits) {
    for (const habit of input.habits) {
      if (!habit.isActive || !habit.reminderTime) continue;
      for (let offset = 0; offset < 8; offset += 1) {
        const date = addDaysToDateKey(today, offset);
        if (
          isHabitScheduledOn(habit.frequency, habit.startDate, date) &&
          !habit.completedDates.includes(date)
        ) {
          add(
            `habit:${habit.id}:${date}`,
            habit.name,
            'A small step keeps your habit moving.',
            date,
            habit.reminderTime,
            { kind: 'habit' },
          );
        }
      }
    }
  }

  if (input.preferences.calendar) {
    for (const event of input.events) {
      if (event.startDate < today) continue;
      add(
        `event:${event.id}`,
        event.title,
        'Your calendar event is coming up.',
        event.startDate,
        event.startTime ?? '09:00',
        { kind: 'event' },
      );
    }
  }

  if (input.preferences.focus && input.activeFocusSession?.status === 'running') {
    const active = input.activeFocusSession;
    if (active.endsAt) {
      const fireAt = active.endsAt;
      if (fireAt > now) {
        desired.push({
          key: `focus:${active.id}`,
          title: 'Focus session complete',
          body: 'Your focus block is complete. Take a moment to reset.',
          fireAt,
          target: { kind: 'focus' },
        });
      }
    }
  }

  if (input.preferences.career) {
    for (const application of input.applications) {
      if (
        application.status === 'Rejected' ||
        application.status === 'Withdrawn' ||
        application.status === 'Offer'
      ) {
        continue;
      }
      if (application.deadline && application.deadline >= today) {
        add(
          `career:deadline:${application.id}`,
          `${application.company} · application deadline`,
          `${application.jobTitle} application deadline.`,
          application.deadline,
          '09:00',
          { kind: 'career', id: application.id },
        );
      }
      if (application.interviewDate && application.interviewDate >= today) {
        add(
          `career:interview:${application.id}`,
          `${application.company} · interview`,
          `Interview for ${application.jobTitle}.`,
          application.interviewDate,
          '09:00',
          { kind: 'career', id: application.id },
        );
      }
    }
  }

  return desired;
}

function parseManagedNotificationData(
  value: unknown,
): ManagedNotificationData | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Partial<ManagedNotificationData>;
  if (
    data.mindos !== true ||
    typeof data.key !== 'string' ||
    typeof data.userId !== 'string' ||
    typeof data.fireAt !== 'number' ||
    !data.target ||
    typeof data.target !== 'object'
  ) {
    return null;
  }
  return data as ManagedNotificationData;
}

function isNotificationTarget(value: unknown): value is NotificationTarget {
  if (!value || typeof value !== 'object') return false;
  const target = value as Partial<NotificationTarget>;
  if (target.kind === 'task' || target.kind === 'career') {
    return typeof target.id === 'string' && target.id.length > 0;
  }
  return (
    target.kind === 'habit' ||
    target.kind === 'event' ||
    target.kind === 'focus'
  );
}

async function reconcile(input: ReminderSyncInput): Promise<void> {
  const permissionStatus = await getReminderPermissionStatus();
  if (permissionStatus !== 'granted') {
    await cancelManagedReminders();
    return;
  }

  const desired = new Map(
    buildDesiredReminders(input).map((reminder) => [reminder.key, reminder]),
  );
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const existing = new Map<
    string,
    { identifier: string; data: ManagedNotificationData }
  >();

  for (const request of scheduled) {
    const data = parseManagedNotificationData(request.content.data);
    if (!data) continue;
    if (data.userId !== input.uid) {
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
      continue;
    }
    const duplicate = existing.get(data.key);
    if (duplicate) {
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
      continue;
    }
    existing.set(data.key, { identifier: request.identifier, data });
  }

  for (const [key, request] of existing) {
    const target = desired.get(key);
    if (!target || target.fireAt !== request.data.fireAt) {
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
      existing.delete(key);
    }
  }

  for (const reminder of desired.values()) {
    if (existing.has(reminder.key)) continue;
    const data: ManagedNotificationData = {
      mindos: true,
      key: reminder.key,
      userId: input.uid,
      fireAt: reminder.fireAt,
      target: reminder.target,
    };
    await Notifications.scheduleNotificationAsync({
      content: {
        title: reminder.title,
        body: reminder.body,
        data,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(reminder.fireAt),
      },
    });
  }
}

export function synchronizeLocalReminders(
  input: ReminderSyncInput,
): Promise<void> {
  const operation = syncPromise
    .catch(() => undefined)
    .then(() => reconcile(input));
  syncPromise = operation;
  return operation;
}

async function cancelManagedReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const request of scheduled) {
    if (parseManagedNotificationData(request.content.data)) {
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
    }
  }
}

export function cancelMindOSReminders(): Promise<void> {
  const operation = syncPromise
    .catch(() => undefined)
    .then(cancelManagedReminders);
  syncPromise = operation;
  return operation;
}

export function notificationTargetFromResponse(
  response: Notifications.NotificationResponse,
  expectedUserId: string,
): NotificationTarget | null {
  const data = parseManagedNotificationData(
    response.notification.request.content.data,
  );
  return data?.userId === expectedUserId && isNotificationTarget(data.target)
    ? data.target
    : null;
}
