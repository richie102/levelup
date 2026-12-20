import type {
  Category,
  Completion,
  DailyQuest,
  DailyQuestSet,
  Task,
} from '../types/models';
import { isTaskScheduledOnDate } from './date';
import {
  buildCompletionLookup,
  calculateLevelProgress,
  computeCategoryXp,
  computeGlobalXp,
  isCompletionSatisfied,
} from './xp';

export interface EvaluatedQuest {
  quest: DailyQuest;
  current: number;
  target: number;
  ratio: number;
  isCompleted: boolean;
}

function hashDate(dateKey: string): number {
  let h = 0;
  for (let i = 0; i < dateKey.length; i++) {
    h = (h * 31 + dateKey.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function generateDailyQuestSet(
  dateKey: string,
  categories: Category[],
  tasks: Task[],
  completions: Completion[],
  existingQuests: Record<string, DailyQuestSet>,
  streakThreshold: number,
  now: Date = new Date()
): DailyQuestSet {
  const globalXp = computeGlobalXp(tasks, completions, existingQuests);
  const level = calculateLevelProgress(globalXp).level;
  const scaleBonus = Math.min(10, Math.floor((level - 1) / 2) * 2);

  const easyXp = 30 + scaleBonus; // 30..40
  const medXp = 40 + scaleBonus; // 40..50
  const hardXp = 50 + scaleBonus; // 50..60

  const scheduledToday = tasks.filter(
    (t) => !t.archivedAt && isTaskScheduledOnDate(t, dateKey)
  );
  const catMap = new Map(categories.map((c) => [c.id, c]));

  // Find weakest category with at least 1 task today
  const scheduledCats = categories
    .filter((c) => scheduledToday.some((t) => t.categoryId === c.id))
    .map((c) => ({
      cat: c,
      xp: computeCategoryXp(c.id, tasks, completions),
      count: scheduledToday.filter((t) => t.categoryId === c.id).length,
    }))
    .sort((a, b) => a.xp - b.xp);

  const seed = hashDate(dateKey);
  const weakest = scheduledCats[0];
  const multiTaskCat = scheduledCats.find((c) => c.count >= 2);
  const numericTask = scheduledToday.find((t) => Boolean(t.target));

  // 1. Easy quest
  const easyQuest: DailyQuest = weakest
    ? {
        id: `q-easy-${dateKey}`,
        title: `Do a task in ${weakest.cat.name}`,
        difficulty: 'easy',
        xp: easyXp,
        metricType: 'category_any',
        targetCount: 1,
        categoryId: weakest.cat.id,
      }
    : {
        id: `q-easy-${dateKey}`,
        title: 'Complete 1 task today',
        difficulty: 'easy',
        xp: easyXp,
        metricType: 'complete_count',
        targetCount: 1,
      };

  // 2. Medium quest
  let medQuest: DailyQuest;
  if (now.getHours() < 12 && scheduledToday.length >= 3 && seed % 3 === 0) {
    medQuest = {
      id: `q-med-${dateKey}`,
      title: 'Complete 3 tasks before noon',
      difficulty: 'medium',
      xp: medXp,
      metricType: 'before_noon',
      targetCount: 3,
    };
  } else if (multiTaskCat) {
    medQuest = {
      id: `q-med-${dateKey}`,
      title: `Finish every ${multiTaskCat.cat.name} task`,
      difficulty: 'medium',
      xp: medXp,
      metricType: 'category_all',
      targetCount: multiTaskCat.count,
      categoryId: multiTaskCat.cat.id,
    };
  } else {
    const targetCount = Math.max(1, Math.min(3, scheduledToday.length));
    medQuest = {
      id: `q-med-${dateKey}`,
      title: `Complete ${targetCount} task${targetCount > 1 ? 's' : ''} today`,
      difficulty: 'medium',
      xp: medXp,
      metricType: 'complete_count',
      targetCount,
    };
  }

  // 3. Hard quest
  let hardQuest: DailyQuest;
  if (numericTask && numericTask.target && seed % 2 === 0) {
    const cat = catMap.get(numericTask.categoryId);
    hardQuest = {
      id: `q-hard-${dateKey}`,
      title: `Hit your ${numericTask.name} target`,
      difficulty: 'hard',
      xp: hardXp,
      metricType: 'target_hit',
      targetCount: numericTask.target.goal,
      taskId: numericTask.id,
      categoryId: cat?.id,
    };
  } else {
    hardQuest = {
      id: `q-hard-${dateKey}`,
      title: `Reach ${streakThreshold}% daily completion`,
      difficulty: 'hard',
      xp: hardXp,
      metricType: 'daily_threshold',
      targetCount: streakThreshold,
    };
  }

  return {
    date: dateKey,
    items: [easyQuest, medQuest, hardQuest],
    chestClaimed: false,
  };
}

export function evaluateQuestProgress(
  quest: DailyQuest,
  dateKey: string,
  tasks: Task[],
  completions: Completion[],
  streakThreshold: number
): EvaluatedQuest {
  const completionMap = buildCompletionLookup(completions);
  const scheduledToday = tasks.filter(
    (t) => !t.archivedAt && isTaskScheduledOnDate(t, dateKey)
  );
  const taskMap = new Map(scheduledToday.map((t) => [t.id, t]));

  const satisfiedToday = completions.filter((c) => {
    if (c.date !== dateKey) return false;
    const t = taskMap.get(c.taskId);
    return Boolean(t && isCompletionSatisfied(t, c.value));
  });

  let current = 0;
  let target = Math.max(1, quest.targetCount);

  switch (quest.metricType) {
    case 'complete_count': {
      current = satisfiedToday.length;
      break;
    }
    case 'before_noon': {
      current = satisfiedToday.filter((c) => {
        if (!c.completedAt) return false;
        return new Date(c.completedAt).getHours() < 12;
      }).length;
      break;
    }
    case 'category_any': {
      current = satisfiedToday.filter(
        (c) => taskMap.get(c.taskId)?.categoryId === quest.categoryId
      ).length;
      target = 1;
      break;
    }
    case 'category_all': {
      const catTasks = scheduledToday.filter((t) => t.categoryId === quest.categoryId);
      target = Math.max(1, catTasks.length);
      current = catTasks.filter((t) =>
        isCompletionSatisfied(t, completionMap.get(`${dateKey}::${t.id}`) ?? 0)
      ).length;
      break;
    }
    case 'target_hit': {
      if (quest.taskId) {
        const t = tasks.find((x) => x.id === quest.taskId);
        target = t?.target?.goal ?? quest.targetCount;
        current = completionMap.get(`${dateKey}::${quest.taskId}`) ?? 0;
      }
      break;
    }
    case 'sleep_before_23': {
      current = satisfiedToday.filter((c) => {
        const t = taskMap.get(c.taskId);
        if (!t || t.categoryId !== 'cat-sleep') return false;
        if (!c.completedAt) return true;
        return new Date(c.completedAt).getHours() < 23;
      }).length;
      target = 1;
      break;
    }
    case 'daily_threshold': {
      target = streakThreshold;
      current =
        scheduledToday.length > 0
          ? Math.round((satisfiedToday.length / scheduledToday.length) * 100)
          : 0;
      break;
    }
  }

  const ratio = Math.max(0, Math.min(1, current / target));
  const isCompleted = Boolean(quest.completedAt) || current >= target;

  return {
    quest,
    current: Math.min(current, target),
    target,
    ratio: isCompleted ? 1 : ratio,
    isCompleted,
  };
}
