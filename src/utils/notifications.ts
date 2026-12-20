import type { PersistedState } from '../types/models';
import { isTaskScheduledOnDate } from './date';
import { evaluateDayCompletion } from './streaks';
import { buildCompletionLookup, isCompletionSatisfied } from './xp';

const SENT_STORAGE_KEY = 'levelup_notif_sent_v1';

export interface ReminderCandidate {
  id: string;
  timeHHMM: string;
  title: string;
  body: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getNowHHMM(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isTimeInQuietHours(
  timeHHMM: string,
  startHHMM: string,
  endHHMM: string
): boolean {
  const t = toMinutes(timeHHMM);
  const start = toMinutes(startHHMM);
  const end = toMinutes(endHHMM);
  if (start === end) return false;
  if (start < end) {
    return t >= start && t < end;
  }
  // Overnight quiet hours (e.g. 22:30 -> 07:00)
  return t >= start || t < end;
}

export function getSentKeysForDate(dateKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(SENT_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as Record<string, string[]>;
    return new Set(parsed[dateKey] ?? []);
  } catch {
    return new Set();
  }
}

export function markSentKeyForDate(dateKey: string, id: string): void {
  try {
    const raw = localStorage.getItem(SENT_STORAGE_KEY);
    const parsed: Record<string, string[]> = raw ? JSON.parse(raw) : {};
    const list = new Set(parsed[dateKey] ?? []);
    list.add(id);
    localStorage.setItem(
      SENT_STORAGE_KEY,
      JSON.stringify({ [dateKey]: Array.from(list) })
    );
  } catch {
    // Ignore storage errors
  }
}

export async function ensureNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing;
    return await navigator.serviceWorker.register('/sw-notifications.js');
  } catch {
    return null;
  }
}

export async function dispatchBrowserNotification(
  title: string,
  body: string,
  tag: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    const reg = await ensureNotificationServiceWorker();
    if (reg && 'showNotification' in reg) {
      await reg.showNotification(title, {
        body,
        tag,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
      });
      return true;
    }
    new Notification(title, { body, tag, icon: '/icon-192.png' });
    return true;
  } catch {
    return false;
  }
}

export function buildTodayReminders(
  state: PersistedState,
  todayKey: string
): ReminderCandidate[] {
  const { notificationSettings, tasks, completions, settings, freezesUsed, restDays } = state;
  if (!notificationSettings.enabled) return [];

  const mutedSet = new Set(notificationSettings.mutedCategoryIds);
  const completionMap = buildCompletionLookup(completions);
  const scheduledToday = tasks.filter(
    (t) => !t.archivedAt && isTaskScheduledOnDate(t, todayKey)
  );
  const candidates: ReminderCandidate[] = [];

  // 1. Morning briefing
  if (notificationSettings.morningEnabled && scheduledToday.length > 0) {
    candidates.push({
      id: `morning-${todayKey}`,
      timeHHMM: notificationSettings.morningTime,
      title: 'Morning Briefing',
      body: `${scheduledToday.length} task${scheduledToday.length === 1 ? '' : 's'} scheduled for today.`,
    });
  }

  // 2. Per-task reminders
  for (const task of scheduledToday) {
    if (!task.reminderTime || mutedSet.has(task.categoryId)) continue;
    const val = completionMap.get(`${todayKey}::${task.id}`) ?? 0;
    if (isCompletionSatisfied(task, val)) continue;
    candidates.push({
      id: `task-${task.id}-${todayKey}`,
      timeHHMM: task.reminderTime,
      title: task.name,
      body: `+${task.xp} XP waiting today.`,
    });
  }

  // 3. Evening streak-at-risk nudge
  if (notificationSettings.eveningEnabled) {
    const evalToday = evaluateDayCompletion(
      todayKey,
      tasks,
      completionMap,
      settings.streakThreshold,
      freezesUsed,
      restDays
    );
    if (
      evalToday.scheduledCount > 0 &&
      !evalToday.qualified &&
      !evalToday.restDay &&
      !evalToday.frozen
    ) {
      candidates.push({
        id: `evening-streak-${todayKey}`,
        timeHHMM: notificationSettings.eveningTime,
        title: 'Streak at risk',
        body: `You are at ${evalToday.ratePct}% today — reach ${settings.streakThreshold}% to keep your streak.`,
      });
    }
  }

  return candidates.filter(
    (c) =>
      !isTimeInQuietHours(
        c.timeHHMM,
        notificationSettings.quietHoursStart,
        notificationSettings.quietHoursEnd
      )
  );
}
