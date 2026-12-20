import { useMemo } from 'react';
import { useLevelup } from '../store/LevelupContext';
import type {
  Category,
  CategoryStats,
  DailySummaryData,
  Profile,
  TodayTaskView,
} from '../types/models';
import { isTaskScheduledOnDate } from '../utils/date';
import { computeDailySummary } from '../utils/stats';
import {
  computeStreakStats,
  findFreezableMissedDate,
  getFreezesRemainingForWeek,
} from '../utils/streaks';
import {
  buildCompletionLookup,
  calculateLevelProgress,
  computeCategoryXp,
  computeGlobalXp,
  computeXpForDate,
  isCompletionSatisfied,
} from '../utils/xp';

export interface TodayCategoryGroup {
  category: Category;
  stats: CategoryStats;
  tasks: TodayTaskView[];
  completedCount: number;
}

export function useDerivedStats() {
  const { state, todayKey } = useLevelup();

  return useMemo(() => {
    const {
      categories,
      tasks,
      completions,
      dayLogs,
      settings,
      freezesUsed,
      bonusFreezesByWeek,
      restDays,
      quests,
    } = state;
    const sortedCategories = [...categories].sort((a, b) => a.order - b.order);
    const completionMap = buildCompletionLookup(completions);

    // Global Profile
    const globalXp = computeGlobalXp(tasks, completions, quests);
    const globalLevelProgress = calculateLevelProgress(globalXp);
    const globalStreaks = computeStreakStats(
      tasks,
      completions,
      settings.streakThreshold,
      todayKey,
      freezesUsed,
      restDays
    );

    const freezesRemaining = getFreezesRemainingForWeek(
      freezesUsed,
      bonusFreezesByWeek,
      todayKey
    );
    const freezableMissedDate = findFreezableMissedDate(
      tasks,
      completions,
      settings.streakThreshold,
      freezesUsed,
      bonusFreezesByWeek,
      restDays,
      todayKey
    );

    const profile: Profile = {
      ...globalLevelProgress,
      overallStreak: globalStreaks.currentStreak,
      bestStreak: globalStreaks.bestStreak,
    };

    // Per-category stats
    const categoryStatsMap = new Map<string, CategoryStats>();
    for (const cat of sortedCategories) {
      const catTasks = tasks.filter((t) => t.categoryId === cat.id);
      const catXp = computeCategoryXp(cat.id, tasks, completions);
      const catLevel = calculateLevelProgress(catXp);
      const catStreaks = computeStreakStats(
        catTasks,
        completions,
        settings.streakThreshold,
        todayKey,
        freezesUsed,
        restDays
      );
      categoryStatsMap.set(cat.id, {
        categoryId: cat.id,
        levelProgress: catLevel,
        streak: catStreaks.currentStreak,
      });
    }

    // Today's grouped checklist + all category summaries for Today bento
    let todayTotal = 0;
    let todayCompleted = 0;
    const todayGroups: TodayCategoryGroup[] = [];
    const todayCategorySummaries: TodayCategoryGroup[] = [];

    for (const cat of sortedCategories) {
      const scheduledTasks = tasks
        .filter((t) => t.categoryId === cat.id && isTaskScheduledOnDate(t, todayKey))
        .sort((a, b) => a.order - b.order);

      let groupCompleted = 0;
      const taskViews: TodayTaskView[] = scheduledTasks.map((task) => {
        const val = completionMap.get(`${todayKey}::${task.id}`) ?? 0;
        const satisfied = isCompletionSatisfied(task, val);
        if (satisfied) groupCompleted += 1;
        const progressPct = task.target
          ? Math.min(100, Math.round((val / task.target.goal) * 100))
          : satisfied
            ? 100
            : 0;

        return {
          task,
          completionValue: val,
          isCompleted: satisfied,
          progressPct,
        };
      });

      todayTotal += taskViews.length;
      todayCompleted += groupCompleted;

      const summaryObj: TodayCategoryGroup = {
        category: cat,
        stats: categoryStatsMap.get(cat.id)!,
        tasks: taskViews,
        completedCount: groupCompleted,
      };
      todayCategorySummaries.push(summaryObj);
      if (scheduledTasks.length > 0) {
        todayGroups.push(summaryObj);
      }
    }

    const todayCompletionPct =
      todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;
    const todayXp = computeXpForDate(todayKey, tasks, completions, quests);

    const todaySummary: DailySummaryData = computeDailySummary(
      todayKey,
      tasks,
      completions,
      dayLogs,
      settings.streakThreshold,
      freezesUsed,
      restDays
    );

    return {
      profile,
      sortedCategories,
      categoryStatsMap,
      todayGroups,
      todayCategorySummaries,
      todayTotal,
      todayCompleted,
      todayCompletionPct,
      todayXp,
      todaySummary,
      freezesRemaining,
      freezableMissedDate,
    };
  }, [state, todayKey]);
}
