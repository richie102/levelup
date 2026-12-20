import type { Task, Weekday } from '../types/models';

export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateKey: string, delta: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return toLocalDateKey(date);
}

export function getWeekday(dateKey: string): Weekday {
  return parseLocalDateKey(dateKey).getDay() as Weekday;
}

export function formatDisplayDate(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDay(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
}

export function getRecentDateKeys(days: number, endDateKey: string = toLocalDateKey()): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    result.push(addDays(endDateKey, -i));
  }
  return result;
}

export function getMondayWeekKey(dateKey: string = toLocalDateKey()): string {
  const date = parseLocalDateKey(dateKey);
  const day = date.getDay(); // 0 = Sun ... 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDays(dateKey, diffToMonday);
}

export function getWeekDateKeys(weekStartKey: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStartKey, i));
}

export const WEEKDAY_LABELS: { day: Weekday; short: string; label: string }[] = [
  { day: 1, short: 'M', label: 'Mon' },
  { day: 2, short: 'T', label: 'Tue' },
  { day: 3, short: 'W', label: 'Wed' },
  { day: 4, short: 'T', label: 'Thu' },
  { day: 5, short: 'F', label: 'Fri' },
  { day: 6, short: 'S', label: 'Sat' },
  { day: 0, short: 'S', label: 'Sun' },
];

export function isTaskScheduledOnDate(task: Task, dateKey: string): boolean {
  const createdKey = toLocalDateKey(new Date(task.createdAt));
  if (dateKey < createdKey) return false;
  if (task.archivedAt) {
    const archivedKey = toLocalDateKey(new Date(task.archivedAt));
    if (dateKey >= archivedKey) return false;
  }
  if (task.schedule.type === 'daily') return true;
  const weekday = getWeekday(dateKey);
  return task.schedule.days.includes(weekday);
}

export function describeSchedule(task: Task): string {
  if (task.schedule.type === 'daily') return 'Daily';
  if (task.schedule.days.length === 7) return 'Daily';
  if (task.schedule.days.length === 0) return 'No days';
  const map = new Map(WEEKDAY_LABELS.map((w) => [w.day, w.label]));
  return task.schedule.days.map((d) => map.get(d) ?? '').join(', ');
}
