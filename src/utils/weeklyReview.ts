import type { Category, PersistedState, Task } from '../types/models';
import {
  addDays,
  formatShortDay,
  getMondayWeekKey,
  getWeekDateKeys,
  isTaskScheduledOnDate,
  toLocalDateKey,
} from './date';
import { evaluateDayCompletion } from './streaks';
import { buildCompletionLookup, computeXpForDate, isCompletionSatisfied } from './xp';

export interface SuggestedAdjustment {
  type: 'lower_target' | 'shift_time' | 'add_starter';
  label: string;
  taskId?: string;
  categoryId: string;
  newGoal?: number;
  newTime?: string;
}

export interface WeeklyReviewSnapshot {
  weekKey: string;
  weekScorePct: number;
  lastWeekScorePct: number;
  deltaVsLastWeek: number;
  xpEarned: number;
  questsCompleted: number;
  dayBreakdown: { date: string; label: string; ratePct: number; scheduled: number }[];
  bestDay: { date: string; ratePct: number } | null;
  worstDay: { date: string; ratePct: number } | null;
  strongestCategory: { category: Category; pct: number; dailyPcts: number[] } | null;
  weakestCategory: { category: Category; pct: number; dailyPcts: number[] } | null;
  suggestion: SuggestedAdjustment | null;
}

function computeWeekAggregate(
  weekKey: string,
  state: PersistedState,
  maxDateKey: string
) {
  const dates = getWeekDateKeys(weekKey).filter((d) => d <= maxDateKey);
  const completionMap = buildCompletionLookup(state.completions);
  let totalScheduled = 0;
  let totalCompleted = 0;
  let xpEarned = 0;
  let questsCompleted = 0;

  const dayBreakdown = getWeekDateKeys(weekKey).map((d) => {
    const label = formatShortDay(d).slice(0, 2);
    if (d > maxDateKey) {
      return { date: d, label, ratePct: 0, scheduled: 0 };
    }
    const ev = evaluateDayCompletion(
      d,
      state.tasks,
      completionMap,
      state.settings.streakThreshold,
      state.freezesUsed,
      state.restDays
    );
    totalScheduled += ev.scheduledCount;
    totalCompleted += ev.completedCount;
    xpEarned += computeXpForDate(d, state.tasks, state.completions, state.quests);
    const qSet = state.quests[d];
    if (qSet) {
      questsCompleted += qSet.items.filter((q) => Boolean(q.completedAt)).length;
    }
    return {
      date: d,
      label,
      ratePct: ev.ratePct,
      scheduled: ev.scheduledCount,
    };
  });

  const scorePct =
    totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;

  return { scorePct, xpEarned, questsCompleted, dayBreakdown, activeDates: dates };
}

export function computeWeeklyReviewSnapshot(
  state: PersistedState,
  todayKey: string = toLocalDateKey(),
  weekKey: string = getMondayWeekKey(todayKey)
): WeeklyReviewSnapshot {
  const current = computeWeekAggregate(weekKey, state, todayKey);
  const prevWeekKey = addDays(weekKey, -7);
  const prev = computeWeekAggregate(prevWeekKey, state, addDays(weekKey, -1));
  const deltaVsLastWeek = current.scorePct - prev.scorePct;

  const scheduledDays = current.dayBreakdown.filter((d) => d.scheduled > 0);
  const sortedDays = [...scheduledDays].sort((a, b) => b.ratePct - a.ratePct);
  const bestDay = sortedDays[0]
    ? { date: sortedDays[0].date, ratePct: sortedDays[0].ratePct }
    : null;
  const worstDay = sortedDays[sortedDays.length - 1]
    ? {
        date: sortedDays[sortedDays.length - 1].date,
        ratePct: sortedDays[sortedDays.length - 1].ratePct,
      }
    : null;

  const completionMap = buildCompletionLookup(state.completions);
  const weekDates = getWeekDateKeys(weekKey);

  const catScores = state.categories
    .map((cat) => {
      const catTasks = state.tasks.filter((t) => t.categoryId === cat.id);
      let sched = 0;
      let done = 0;
      const dailyPcts = weekDates.map((d) => {
        if (d > todayKey) return 0;
        const dayTasks = catTasks.filter((t) => isTaskScheduledOnDate(t, d));
        if (dayTasks.length === 0) return 0;
        sched += dayTasks.length;
        const dayDone = dayTasks.filter((t) =>
          isCompletionSatisfied(t, completionMap.get(`${d}::${t.id}`) ?? 0)
        ).length;
        done += dayDone;
        return Math.round((dayDone / dayTasks.length) * 100);
      });
      const pct = sched > 0 ? Math.round((done / sched) * 100) : 0;
      return { category: cat, pct, dailyPcts, sched };
    })
    .filter((c) => c.sched > 0 || state.categories.length > 0)
    .sort((a, b) => b.pct - a.pct);

  const strongest = catScores[0]
    ? { category: catScores[0].category, pct: catScores[0].pct, dailyPcts: catScores[0].dailyPcts }
    : null;
  const weakest = catScores[catScores.length - 1]
    ? {
        category: catScores[catScores.length - 1].category,
        pct: catScores[catScores.length - 1].pct,
        dailyPcts: catScores[catScores.length - 1].dailyPcts,
      }
    : null;

  let suggestion: SuggestedAdjustment | null = null;
  if (weakest) {
    const weakTasks: Task[] = state.tasks.filter(
      (t) => t.categoryId === weakest.category.id && !t.archivedAt
    );
    const numericTask = weakTasks.find((t) => t.target && t.target.goal > 1);
    if (numericTask && numericTask.target) {
      const newGoal = Math.max(1, Math.round(numericTask.target.goal * 0.8));
      suggestion = {
        type: 'lower_target',
        label: `Lower "${numericTask.name}" target from ${numericTask.target.goal} to ${newGoal} ${numericTask.target.unit}`,
        taskId: numericTask.id,
        categoryId: weakest.category.id,
        newGoal,
      };
    } else if (weakTasks[0]) {
      const targetTask = weakTasks[0];
      const newTime = targetTask.reminderTime === '09:00' ? '18:00' : '09:00';
      suggestion = {
        type: 'shift_time',
        label: `Schedule "${targetTask.name}" reminder at ${newTime}`,
        taskId: targetTask.id,
        categoryId: weakest.category.id,
        newTime,
      };
    } else {
      suggestion = {
        type: 'add_starter',
        label: `Add a quick 10 min starter task to ${weakest.category.name}`,
        categoryId: weakest.category.id,
      };
    }
  }

  return {
    weekKey,
    weekScorePct: current.scorePct,
    lastWeekScorePct: prev.scorePct,
    deltaVsLastWeek,
    xpEarned: current.xpEarned,
    questsCompleted: current.questsCompleted,
    dayBreakdown: current.dayBreakdown,
    bestDay,
    worstDay,
    strongestCategory: strongest,
    weakestCategory: weakest,
    suggestion,
  };
}
