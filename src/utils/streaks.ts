import type { Completion, Task, Weekday } from '../types/models';
import {
  addDays,
  getMondayWeekKey,
  getWeekDateKeys,
  getWeekday,
  isTaskScheduledOnDate,
  toLocalDateKey,
} from './date';
import { buildCompletionLookup, isCompletionSatisfied } from './xp';

export interface DayRateResult {
  scheduledCount: number;
  completedCount: number;
  ratePct: number;
  qualified: boolean;
  frozen: boolean;
  restDay: boolean;
}

export const WEEKLY_BASE_FREEZES = 2;

export function getFreezesRemainingForWeek(
  freezesUsed: Record<string, boolean>,
  bonusFreezesByWeek: Record<string, number>,
  dateKey: string = toLocalDateKey()
): number {
  const weekKey = getMondayWeekKey(dateKey);
  const weekDates = getWeekDateKeys(weekKey);
  const usedCount = weekDates.filter((d) => Boolean(freezesUsed[d])).length;
  const bonus = bonusFreezesByWeek[weekKey] ?? 0;
  return Math.max(0, WEEKLY_BASE_FREEZES + bonus - usedCount);
}

export function evaluateDayCompletion(
  dateKey: string,
  tasks: Task[],
  completionMap: Map<string, number>,
  thresholdPct: number,
  freezesUsed: Record<string, boolean> = {},
  restDays: Weekday[] = []
): DayRateResult {
  const frozen = Boolean(freezesUsed[dateKey]);
  const restDay = restDays.includes(getWeekday(dateKey));
  const scheduled = tasks.filter((t) => isTaskScheduledOnDate(t, dateKey));
  if (scheduled.length === 0) {
    return {
      scheduledCount: 0,
      completedCount: 0,
      ratePct: 0,
      qualified: frozen,
      frozen,
      restDay,
    };
  }
  let completedCount = 0;
  for (const task of scheduled) {
    const val = completionMap.get(`${dateKey}::${task.id}`) ?? 0;
    if (isCompletionSatisfied(task, val)) {
      completedCount += 1;
    }
  }
  const ratePct = Math.round((completedCount / scheduled.length) * 100);
  return {
    scheduledCount: scheduled.length,
    completedCount,
    ratePct,
    qualified: ratePct >= thresholdPct || frozen,
    frozen,
    restDay,
  };
}

function getEarliestTaskDate(tasks: Task[], fallbackDate: string): string {
  if (tasks.length === 0) return fallbackDate;
  let minDate = fallbackDate;
  for (const t of tasks) {
    const created = toLocalDateKey(new Date(t.createdAt));
    if (created < minDate) minDate = created;
  }
  return minDate;
}

export function computeStreakStats(
  tasks: Task[],
  completions: Completion[],
  thresholdPct: number,
  todayKey: string = toLocalDateKey(),
  freezesUsed: Record<string, boolean> = {},
  restDays: Weekday[] = []
): { currentStreak: number; bestStreak: number } {
  if (tasks.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const completionMap = buildCompletionLookup(completions);
  const earliestDate = getEarliestTaskDate(tasks, todayKey);

  const todayEval = evaluateDayCompletion(
    todayKey,
    tasks,
    completionMap,
    thresholdPct,
    freezesUsed,
    restDays
  );
  let cursor = todayEval.qualified ? todayKey : addDays(todayKey, -1);

  let currentStreak = 0;
  let guard = 0;
  while (cursor >= earliestDate && guard < 1500) {
    guard += 1;
    const evalResult = evaluateDayCompletion(
      cursor,
      tasks,
      completionMap,
      thresholdPct,
      freezesUsed,
      restDays
    );
    // Unscheduled days or planned rest days that weren't completed never break a streak
    if (evalResult.scheduledCount === 0 || (evalResult.restDay && !evalResult.qualified)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (evalResult.qualified) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  let bestStreak = currentStreak;
  let running = 0;
  let scan = earliestDate;
  let scanGuard = 0;
  while (scan <= todayKey && scanGuard < 1500) {
    scanGuard += 1;
    const evalResult = evaluateDayCompletion(
      scan,
      tasks,
      completionMap,
      thresholdPct,
      freezesUsed,
      restDays
    );
    if (evalResult.scheduledCount > 0) {
      if (evalResult.qualified) {
        running += 1;
        if (running > bestStreak) bestStreak = running;
      } else if (!evalResult.restDay) {
        running = 0;
      }
    } else if (evalResult.frozen) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    }
    scan = addDays(scan, 1);
  }

  return { currentStreak, bestStreak };
}

/**
 * Find the most recent missed day (starting from yesterday) that could be saved by a freeze.
 * Returns null if yesterday qualified, is a rest day, already frozen, or no prior streak exists.
 */
export function findFreezableMissedDate(
  tasks: Task[],
  completions: Completion[],
  thresholdPct: number,
  freezesUsed: Record<string, boolean>,
  bonusFreezesByWeek: Record<string, number>,
  restDays: Weekday[],
  todayKey: string = toLocalDateKey()
): string | null {
  const yesterdayKey = addDays(todayKey, -1);
  const earliest = getEarliestTaskDate(tasks, todayKey);
  if (yesterdayKey < earliest) return null;

  const completionMap = buildCompletionLookup(completions);
  const yEval = evaluateDayCompletion(
    yesterdayKey,
    tasks,
    completionMap,
    thresholdPct,
    freezesUsed,
    restDays
  );

  if (yEval.scheduledCount === 0 || yEval.qualified || yEval.restDay || yEval.frozen) {
    return null;
  }

  const freezesLeft = getFreezesRemainingForWeek(freezesUsed, bonusFreezesByWeek, yesterdayKey);
  if (freezesLeft <= 0) return null;

  // Check if user had at least 1 active streak day before yesterday (so a freeze actually saves a streak)
  const priorStreak = computeStreakStats(
    tasks,
    completions,
    thresholdPct,
    addDays(yesterdayKey, -1),
    freezesUsed,
    restDays
  );
  if (priorStreak.currentStreak <= 0) return null;

  return yesterdayKey;
}
