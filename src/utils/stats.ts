import type {
  Category,
  Completion,
  DailyQuestSet,
  DailySummaryData,
  DayLog,
  Task,
  Weekday,
} from '../types/models';
import {
  formatShortDay,
  getRecentDateKeys,
  isTaskScheduledOnDate,
  toLocalDateKey,
} from './date';
import { computeStreakStats, evaluateDayCompletion } from './streaks';
import {
  buildCompletionLookup,
  computeXpForDate,
  isCompletionSatisfied,
} from './xp';

export interface CategoryCompletionChartItem {
  categoryId: string;
  name: string;
  emoji: string;
  completionPct: number;
  completedCount: number;
  scheduledCount: number;
  color: string;
}

export interface XpTimelineItem {
  date: string;
  label: string;
  xp: number;
}

export interface HeatmapCell {
  date: string;
  ratePct: number;
  scheduledCount: number;
  completedCount: number;
  qualified: boolean;
  frozen: boolean;
  restDay: boolean;
  xp: number;
}

export function computeCategoryCompletionSeries(
  categories: Category[],
  tasks: Task[],
  completions: Completion[],
  days: number,
  colorLookup: (accent: Category['accent']) => string,
  endDateKey: string = toLocalDateKey()
): CategoryCompletionChartItem[] {
  const dates = getRecentDateKeys(days, endDateKey);
  const completionMap = buildCompletionLookup(completions);

  return [...categories]
    .sort((a, b) => a.order - b.order)
    .map((cat) => {
      const catTasks = tasks.filter((t) => t.categoryId === cat.id);
      let scheduledTotal = 0;
      let completedTotal = 0;

      for (const dateKey of dates) {
        const scheduled = catTasks.filter((t) => isTaskScheduledOnDate(t, dateKey));
        scheduledTotal += scheduled.length;
        for (const task of scheduled) {
          const val = completionMap.get(`${dateKey}::${task.id}`) ?? 0;
          if (isCompletionSatisfied(task, val)) {
            completedTotal += 1;
          }
        }
      }

      const completionPct =
        scheduledTotal > 0 ? Math.round((completedTotal / scheduledTotal) * 100) : 0;

      return {
        categoryId: cat.id,
        name: cat.name,
        emoji: cat.emoji,
        completionPct,
        completedCount: completedTotal,
        scheduledCount: scheduledTotal,
        color: colorLookup(cat.accent),
      };
    });
}

export function computeXpTimeline(
  tasks: Task[],
  completions: Completion[],
  days: number,
  endDateKey: string = toLocalDateKey(),
  quests?: Record<string, DailyQuestSet>
): XpTimelineItem[] {
  const dates = getRecentDateKeys(days, endDateKey);
  return dates.map((dateKey) => ({
    date: dateKey,
    label: days <= 7 ? formatShortDay(dateKey) : dateKey.slice(5),
    xp: computeXpForDate(dateKey, tasks, completions, quests),
  }));
}

export function computeHeatmapCells(
  tasks: Task[],
  completions: Completion[],
  thresholdPct: number,
  days: number = 91,
  endDateKey: string = toLocalDateKey(),
  freezesUsed: Record<string, boolean> = {},
  restDays: Weekday[] = []
): HeatmapCell[] {
  const dates = getRecentDateKeys(days, endDateKey);
  const completionMap = buildCompletionLookup(completions);

  return dates.map((dateKey) => {
    const evalResult = evaluateDayCompletion(
      dateKey,
      tasks,
      completionMap,
      thresholdPct,
      freezesUsed,
      restDays
    );
    const xp = computeXpForDate(dateKey, tasks, completions);
    return {
      date: dateKey,
      ratePct: evalResult.ratePct,
      scheduledCount: evalResult.scheduledCount,
      completedCount: evalResult.completedCount,
      qualified: evalResult.qualified,
      frozen: evalResult.frozen,
      restDay: evalResult.restDay,
      xp,
    };
  });
}

export function computeDailySummary(
  dateKey: string,
  tasks: Task[],
  completions: Completion[],
  dayLogs: Record<string, DayLog>,
  streakThreshold: number,
  freezesUsed: Record<string, boolean> = {},
  restDays: Weekday[] = []
): DailySummaryData {
  const completionMap = buildCompletionLookup(completions);
  const scheduled = tasks.filter((t) => isTaskScheduledOnDate(t, dateKey));
  const completedTasks: Task[] = [];
  const missedTasks: Task[] = [];

  for (const task of scheduled) {
    const val = completionMap.get(`${dateKey}::${task.id}`) ?? 0;
    if (isCompletionSatisfied(task, val)) {
      completedTasks.push(task);
    } else {
      missedTasks.push(task);
    }
  }

  const totalScheduled = scheduled.length;
  const completionRate =
    totalScheduled > 0 ? Math.round((completedTasks.length / totalScheduled) * 100) : 0;
  const streakQualified =
    Boolean(freezesUsed[dateKey]) ||
    (totalScheduled > 0 && completionRate >= streakThreshold);
  const xpEarned = computeXpForDate(dateKey, tasks, completions);
  const { currentStreak } = computeStreakStats(
    tasks,
    completions,
    streakThreshold,
    dateKey,
    freezesUsed,
    restDays
  );

  return {
    date: dateKey,
    completedTasks,
    missedTasks,
    totalScheduled,
    completionRate,
    xpEarned,
    overallStreak: currentStreak,
    streakQualified,
    reflection: dayLogs[dateKey]?.reflection ?? '',
  };
}
