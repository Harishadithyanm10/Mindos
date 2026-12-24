export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateKeyFromValue(value?: string): string | null {
  if (!value) {
    return null;
  }

  const datePrefix = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (datePrefix) {
    return datePrefix;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : getLocalDateKey(date);
}

export function getConsecutiveStreak(
  completedDates: string[],
  today = new Date(),
): number {
  const completed = new Set(completedDates);
  const cursor = new Date(today);
  if (!completed.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (completed.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
