import type { Completion, DailyQuestSet, LevelProgress, Task } from '../types/models';

export function xpNeededForLevel(level: number): number {
  // Level 1 -> 2: 100 XP, Level 2 -> 3: 150 XP, Level 3 -> 4: 200 XP...
  return 100 + Math.max(0, level - 1) * 50;
}

export function calculateLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeXp;
  let needed = xpNeededForLevel(level);

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = xpNeededForLevel(level);
  }

  const progressPct = Math.min(100, Math.round((remaining / needed) * 100));

  return {
    xp: safeXp,
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPct,
  };
}

export function isCompletionSatisfied(task: Task, value: number): boolean {
  if (task.target) {
    return value >= task.target.goal;
  }
  return value >= 1;
}

export function buildCompletionLookup(completions: Completion[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const c of completions) {
    map.set(`${c.date}::${c.taskId}`, c.value);
  }
  return map;
}

export function computeGlobalXp(
  tasks: Task[],
  completions: Completion[],
  quests?: Record<string, DailyQuestSet>
): number {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  let total = 0;
  for (const c of completions) {
    const task = taskMap.get(c.taskId);
    if (!task) continue;
    if (isCompletionSatisfied(task, c.value)) {
      total += task.xp;
    }
  }
  if (quests) {
    for (const qSet of Object.values(quests)) {
      for (const q of qSet.items) {
        if (q.completedAt) total += q.xp;
      }
      if (qSet.chestClaimed && qSet.chestBonusXp) {
        total += qSet.chestBonusXp;
      }
    }
  }
  return total;
}

export function computeCategoryXp(
  categoryId: string,
  tasks: Task[],
  completions: Completion[]
): number {
  const taskMap = new Map(
    tasks.filter((t) => t.categoryId === categoryId).map((t) => [t.id, t])
  );
  let total = 0;
  for (const c of completions) {
    const task = taskMap.get(c.taskId);
    if (!task) continue;
    if (isCompletionSatisfied(task, c.value)) {
      total += task.xp;
    }
  }
  return total;
}

export function computeXpForDate(
  dateKey: string,
  tasks: Task[],
  completions: Completion[],
  quests?: Record<string, DailyQuestSet>
): number {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  let total = 0;
  for (const c of completions) {
    if (c.date !== dateKey) continue;
    const task = taskMap.get(c.taskId);
    if (!task) continue;
    if (isCompletionSatisfied(task, c.value)) {
      total += task.xp;
    }
  }
  const qSet = quests?.[dateKey];
  if (qSet) {
    for (const q of qSet.items) {
      if (q.completedAt) total += q.xp;
    }
    if (qSet.chestClaimed && qSet.chestBonusXp) {
      total += qSet.chestBonusXp;
    }
  }
  return total;
}
