import type {
  Category,
  CategoryStats,
  Completion,
  DayLog,
  Profile,
  Task,
} from '../types/models';
import { isCompletionSatisfied } from './xp';

export interface ArchetypeInfo {
  title: string;
  descriptor: string;
}

export const ARCHETYPE_CATALOG: Record<string, ArchetypeInfo> = {
  Athlete: { title: 'Athlete', descriptor: 'Driven by movement and physical output' },
  Scholar: { title: 'Scholar', descriptor: 'Focused on deep study and mastery' },
  Sleeper: { title: 'Sleeper', descriptor: 'Guarding recovery and circadian rhythm' },
  Alchemist: { title: 'Alchemist', descriptor: 'Fueling daily vitality through nutrition' },
  Balanced: { title: 'Balanced', descriptor: 'Steady progress across every pillar' },
  Grinder: { title: 'Grinder', descriptor: 'Relentless daily volume and execution' },
  Pathfinder: { title: 'Pathfinder', descriptor: 'Forging custom routines with consistency' },
};

export function getRankTitle(level: number): string {
  if (level >= 25) return 'Legend';
  if (level >= 15) return 'Elite';
  if (level >= 10) return 'Veteran';
  if (level >= 6) return 'Contender';
  if (level >= 3) return 'Regular';
  return 'Rookie';
}

export function deriveArchetype(
  categories: Category[],
  categoryStatsMap: Map<string, CategoryStats>,
  tasks: Task[],
  completions: Completion[],
  override?: string | null
): ArchetypeInfo {
  if (override && ARCHETYPE_CATALOG[override]) {
    return ARCHETYPE_CATALOG[override];
  }

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  let totalCompleted = 0;
  for (const c of completions) {
    const t = taskMap.get(c.taskId);
    if (t && isCompletionSatisfied(t, c.value)) totalCompleted += 1;
  }

  const entries = categories.map((c) => ({
    cat: c,
    xp: categoryStatsMap.get(c.id)?.levelProgress.xp ?? 0,
  }));
  const sorted = [...entries].sort((a, b) => b.xp - a.xp);
  const top = sorted[0];
  const second = sorted[1];

  if (!top || top.xp === 0) {
    return ARCHETYPE_CATALOG.Balanced;
  }
  if (totalCompleted >= 50 && second && second.xp >= top.xp * 0.65) {
    return ARCHETYPE_CATALOG.Grinder;
  }
  if (second && second.xp >= top.xp * 0.8) {
    return ARCHETYPE_CATALOG.Balanced;
  }

  const name = top.cat.name.toLowerCase();
  if (name.includes('fit') || top.cat.id === 'cat-fitness') return ARCHETYPE_CATALOG.Athlete;
  if (name.includes('stud') || top.cat.id === 'cat-studies') return ARCHETYPE_CATALOG.Scholar;
  if (name.includes('sleep') || top.cat.id === 'cat-sleep') return ARCHETYPE_CATALOG.Sleeper;
  if (name.includes('nutri') || top.cat.id === 'cat-nutrition') return ARCHETYPE_CATALOG.Alchemist;

  return ARCHETYPE_CATALOG.Pathfinder;
}

export function computeActivityMetrics(
  tasks: Task[],
  completions: Completion[],
  dayLogs: Record<string, DayLog>
): { daysActive: number; tasksCompleted: number; reflectionsCount: number } {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const activeDates = new Set<string>();
  let tasksCompleted = 0;

  for (const c of completions) {
    const t = taskMap.get(c.taskId);
    if (!t) continue;
    if (isCompletionSatisfied(t, c.value)) {
      tasksCompleted += 1;
      activeDates.add(c.date);
    }
  }

  const reflectionsCount = Object.values(dayLogs).filter(
    (d) => d.reflection.trim().length > 0
  ).length;

  return {
    daysActive: activeDates.size,
    tasksCompleted,
    reflectionsCount,
  };
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  iconKey: string;
  unlocked: boolean;
}

export function computeBadges(
  profile: Profile,
  categories: Category[],
  categoryStatsMap: Map<string, CategoryStats>,
  activity: { daysActive: number; tasksCompleted: number; reflectionsCount: number }
): BadgeItem[] {
  const leveledCategories = categories.filter(
    (c) => (categoryStatsMap.get(c.id)?.levelProgress.level ?? 1) >= 2
  ).length;
  const sleepLevel = categoryStatsMap.get('cat-sleep')?.levelProgress.level ?? 1;

  return [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Complete 1 task',
      iconKey: 'pulse',
      unlocked: activity.tasksCompleted >= 1,
    },
    {
      id: 'level-up',
      title: 'Level Up',
      description: 'Reach Level 2',
      iconKey: 'bolt',
      unlocked: profile.level >= 2,
    },
    {
      id: 'week-streak',
      title: '7-Day Streak',
      description: 'Hold a 7d streak',
      iconKey: 'flame',
      unlocked: profile.bestStreak >= 7,
    },
    {
      id: 'centurion',
      title: 'Centurion',
      description: '100 tasks done',
      iconKey: 'target',
      unlocked: activity.tasksCompleted >= 100,
    },
    {
      id: 'steady-14',
      title: 'Steady',
      description: '14 days active',
      iconKey: 'clock',
      unlocked: activity.daysActive >= 14,
    },
    {
      id: 'polymath',
      title: 'Polymath',
      description: '3 groups Lv.2+',
      iconKey: 'compass',
      unlocked: leveledCategories >= 3,
    },
    {
      id: 'reflector',
      title: 'Reflector',
      description: '5 reflections',
      iconKey: 'layers',
      unlocked: activity.reflectionsCount >= 5,
    },
    {
      id: 'rested',
      title: 'Deep Rest',
      description: 'Sleep Lv.2+',
      iconKey: 'moon',
      unlocked: sleepLevel >= 2,
    },
  ];
}
