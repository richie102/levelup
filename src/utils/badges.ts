import type {
  BadgeGroup,
  BadgeRarity,
  BadgeRecord,
  PersistedState,
} from '../types/models';
import { getMondayWeekKey, getWeekDateKeys, isTaskScheduledOnDate } from './date';
import { computeStreakStats, evaluateDayCompletion } from './streaks';
import {
  buildCompletionLookup,
  calculateLevelProgress,
  computeCategoryXp,
  computeGlobalXp,
  isCompletionSatisfied,
} from './xp';

export interface BadgeDefinition {
  id: string;
  group: BadgeGroup;
  name: string;
  description: string;
  requirement: string;
  rarity: BadgeRarity;
  target: number;
  unit: string;
  emblemKey: string;
}

export interface EvaluatedBadge {
  def: BadgeDefinition;
  record?: BadgeRecord;
  unlocked: boolean;
  current: number;
  target: number;
  ratio: number;
}

export const RARITY_STYLE: Record<
  BadgeRarity,
  { color: string; glow: string; label: string }
> = {
  common: { color: '#F5F5F5', glow: 'rgba(255, 255, 255, 0.22)', label: 'Common' },
  rare: { color: '#4C8DFF', glow: 'rgba(76, 141, 255, 0.36)', label: 'Rare' },
  epic: { color: '#9B8CFF', glow: 'rgba(155, 140, 255, 0.4)', label: 'Epic' },
  legendary: { color: '#F5B74C', glow: 'rgba(245, 183, 76, 0.45)', label: 'Legendary' },
};

export const BADGE_GROUPS: BadgeGroup[] = [
  'Streaks',
  'Levels',
  'Volume',
  'Categories',
  'Quests',
  'Consistency',
];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // Streaks
  {
    id: 'streak-3',
    group: 'Streaks',
    name: 'Spark',
    description: 'Three consecutive days above your daily threshold.',
    requirement: 'Reach a 3-day streak',
    rarity: 'common',
    target: 3,
    unit: 'd',
    emblemKey: 'flame-1',
  },
  {
    id: 'streak-7',
    group: 'Streaks',
    name: 'Week Warrior',
    description: 'A full seven-day chain of discipline.',
    requirement: 'Reach a 7-day streak',
    rarity: 'rare',
    target: 7,
    unit: 'd',
    emblemKey: 'flame-2',
  },
  {
    id: 'streak-30',
    group: 'Streaks',
    name: 'Month Master',
    description: 'Thirty days of steady execution.',
    requirement: 'Reach a 30-day streak',
    rarity: 'epic',
    target: 30,
    unit: 'd',
    emblemKey: 'sun',
  },
  {
    id: 'streak-100',
    group: 'Streaks',
    name: 'Eternal Flame',
    description: 'One hundred days unbroken.',
    requirement: 'Reach a 100-day streak',
    rarity: 'legendary',
    target: 100,
    unit: 'd',
    emblemKey: 'crown',
  },

  // Levels
  {
    id: 'level-2',
    group: 'Levels',
    name: 'First Tier',
    description: 'Crossed your first XP threshold.',
    requirement: 'Reach Level 2',
    rarity: 'common',
    target: 2,
    unit: 'lv',
    emblemKey: 'chevron-1',
  },
  {
    id: 'level-5',
    group: 'Levels',
    name: 'Rising',
    description: 'Your habits are compounding.',
    requirement: 'Reach Level 5',
    rarity: 'rare',
    target: 5,
    unit: 'lv',
    emblemKey: 'chevron-2',
  },
  {
    id: 'level-10',
    group: 'Levels',
    name: 'Double Digits',
    description: 'A seasoned practitioner of daily mastery.',
    requirement: 'Reach Level 10',
    rarity: 'epic',
    target: 10,
    unit: 'lv',
    emblemKey: 'prism',
  },
  {
    id: 'level-25',
    group: 'Levels',
    name: 'Apex',
    description: 'Reached the highest rank tier.',
    requirement: 'Reach Level 25',
    rarity: 'legendary',
    target: 25,
    unit: 'lv',
    emblemKey: 'star',
  },

  // Volume
  {
    id: 'vol-1',
    group: 'Volume',
    name: 'First Step',
    description: 'Checked off your very first task.',
    requirement: 'Complete 1 task',
    rarity: 'common',
    target: 1,
    unit: '',
    emblemKey: 'dot-single',
  },
  {
    id: 'vol-10',
    group: 'Volume',
    name: 'Momentum',
    description: 'Ten tasks logged and counting.',
    requirement: 'Complete 10 tasks',
    rarity: 'common',
    target: 10,
    unit: '',
    emblemKey: 'waves',
  },
  {
    id: 'vol-100',
    group: 'Volume',
    name: 'Centurion',
    description: 'One hundred completed habits.',
    requirement: 'Complete 100 tasks',
    rarity: 'epic',
    target: 100,
    unit: '',
    emblemKey: 'hexagon',
  },
  {
    id: 'vol-500',
    group: 'Volume',
    name: 'Unstoppable',
    description: 'Five hundred completed tasks.',
    requirement: 'Complete 500 tasks',
    rarity: 'legendary',
    target: 500,
    unit: '',
    emblemKey: 'infinity',
  },

  // Categories
  {
    id: 'cat-lv5',
    group: 'Categories',
    name: 'Specialist',
    description: 'Deep mastery in a single domain.',
    requirement: 'Reach Level 5 in any category',
    rarity: 'rare',
    target: 5,
    unit: 'lv',
    emblemKey: 'target',
  },
  {
    id: 'cat-poly',
    group: 'Categories',
    name: 'Polymath',
    description: 'Growing across multiple pillars at once.',
    requirement: 'Reach Level 2 in 3 categories',
    rarity: 'rare',
    target: 3,
    unit: '',
    emblemKey: 'triad',
  },
  {
    id: 'cat-sleep3',
    group: 'Categories',
    name: 'Deep Rest',
    description: 'Consistent recovery and rest habits.',
    requirement: 'Reach Level 3 in Sleep',
    rarity: 'rare',
    target: 3,
    unit: 'lv',
    emblemKey: 'crescent',
  },
  {
    id: 'cat-bal',
    group: 'Categories',
    name: 'Balanced Week',
    description: 'Every category above 70% in a week.',
    requirement: 'All categories >= 70% in a week',
    rarity: 'epic',
    target: 1,
    unit: '',
    emblemKey: 'scale',
  },

  // Quests
  {
    id: 'quest-1',
    group: 'Quests',
    name: 'Quest Seeker',
    description: 'Completed your first daily quest.',
    requirement: 'Complete 1 daily quest',
    rarity: 'common',
    target: 1,
    unit: '',
    emblemKey: 'compass',
  },
  {
    id: 'quest-10',
    group: 'Quests',
    name: 'Quest Hunter',
    description: 'Ten daily quests cleared.',
    requirement: 'Complete 10 daily quests',
    rarity: 'rare',
    target: 10,
    unit: '',
    emblemKey: 'diamond',
  },
  {
    id: 'quest-chest',
    group: 'Quests',
    name: 'Treasure',
    description: 'Unlocked a bonus chest by clearing all 3 quests.',
    requirement: 'Open 1 quest chest',
    rarity: 'rare',
    target: 1,
    unit: '',
    emblemKey: 'chest',
  },
  {
    id: 'perfect-day',
    group: 'Quests',
    name: 'Perfect Day',
    description: 'Finished every scheduled task in a day.',
    requirement: '100% completion on any day',
    rarity: 'epic',
    target: 1,
    unit: '',
    emblemKey: 'orbit',
  },

  // Consistency
  {
    id: 'cons-freeze',
    group: 'Consistency',
    name: 'Ice Shield',
    description: 'Protected a streak with a freeze.',
    requirement: 'Use 1 streak freeze',
    rarity: 'common',
    target: 1,
    unit: '',
    emblemKey: 'snowflake',
  },
  {
    id: 'cons-review',
    group: 'Consistency',
    name: 'Reflector',
    description: 'Captured your first weekly review.',
    requirement: 'Save 1 weekly review',
    rarity: 'common',
    target: 1,
    unit: '',
    emblemKey: 'book',
  },
  {
    id: 'cons-backup',
    group: 'Consistency',
    name: 'Archivist',
    description: 'Secured your data with a JSON backup.',
    requirement: 'Export 1 backup',
    rarity: 'common',
    target: 1,
    unit: '',
    emblemKey: 'vault',
  },
  {
    id: 'cons-custom',
    group: 'Consistency',
    name: 'Architect',
    description: 'Tailored Levelup with a custom category.',
    requirement: 'Create a custom category',
    rarity: 'common',
    target: 1,
    unit: '',
    emblemKey: 'grid',
  },
];

const SEEDED_CATEGORY_IDS = new Set([
  'cat-fitness',
  'cat-sleep',
  'cat-nutrition',
  'cat-studies',
  'cat-extra',
]);

export function evaluateAllBadges(
  state: PersistedState,
  todayKey: string
): EvaluatedBadge[] {
  const globalXp = computeGlobalXp(state.tasks, state.completions, state.quests);
  const globalLevel = calculateLevelProgress(globalXp).level;
  const { bestStreak } = computeStreakStats(
    state.tasks,
    state.completions,
    state.settings.streakThreshold,
    todayKey,
    state.freezesUsed,
    state.restDays
  );

  const taskMap = new Map(state.tasks.map((t) => [t.id, t]));
  const completionMap = buildCompletionLookup(state.completions);
  const activeDates = new Set<string>();
  let totalCompletedTasks = 0;

  for (const c of state.completions) {
    const t = taskMap.get(c.taskId);
    if (t && isCompletionSatisfied(t, c.value)) {
      totalCompletedTasks += 1;
      activeDates.add(c.date);
    }
  }

  let hasPerfectDay = false;
  for (const d of activeDates) {
    const ev = evaluateDayCompletion(
      d,
      state.tasks,
      completionMap,
      state.settings.streakThreshold,
      state.freezesUsed,
      state.restDays
    );
    if (ev.scheduledCount > 0 && ev.ratePct >= 100) {
      hasPerfectDay = true;
      break;
    }
  }

  const categoryLevels = state.categories.map((c) => ({
    cat: c,
    level: calculateLevelProgress(
      computeCategoryXp(c.id, state.tasks, state.completions)
    ).level,
  }));
  const maxCatLevel = categoryLevels.reduce((m, c) => Math.max(m, c.level), 1);
  const catsAtLv2Plus = categoryLevels.filter((c) => c.level >= 2).length;
  const sleepLevel =
    categoryLevels.find((c) => c.cat.id === 'cat-sleep')?.level ?? 1;

  // Balanced week check (current week up to today)
  const weekDates = getWeekDateKeys(getMondayWeekKey(todayKey)).filter((d) => d <= todayKey);
  const scheduledCatsThisWeek = state.categories.filter((cat) =>
    weekDates.some((d) =>
      state.tasks.some((t) => t.categoryId === cat.id && isTaskScheduledOnDate(t, d))
    )
  );
  const balancedWeek =
    scheduledCatsThisWeek.length >= 2 &&
    scheduledCatsThisWeek.every((cat) => {
      let sched = 0;
      let done = 0;
      for (const d of weekDates) {
        for (const t of state.tasks) {
          if (t.categoryId === cat.id && isTaskScheduledOnDate(t, d)) {
            sched += 1;
            if (isCompletionSatisfied(t, completionMap.get(`${d}::${t.id}`) ?? 0)) {
              done += 1;
            }
          }
        }
      }
      return sched > 0 && (done / sched) * 100 >= 70;
    });

  let questsCompleted = 0;
  let chestsOpened = 0;
  for (const qSet of Object.values(state.quests)) {
    questsCompleted += qSet.items.filter((q) => Boolean(q.completedAt)).length;
    if (qSet.chestClaimed) chestsOpened += 1;
  }

  const freezesCount = Object.values(state.freezesUsed).filter(Boolean).length;
  const reviewsCount = Object.keys(state.reviews).length;
  const customCategoriesCount = state.categories.filter(
    (c) => !SEEDED_CATEGORY_IDS.has(c.id)
  ).length;

  const progressForId = (id: string): number => {
    switch (id) {
      case 'streak-3':
      case 'streak-7':
      case 'streak-30':
      case 'streak-100':
        return bestStreak;
      case 'level-2':
      case 'level-5':
      case 'level-10':
      case 'level-25':
        return globalLevel;
      case 'vol-1':
      case 'vol-10':
      case 'vol-100':
      case 'vol-500':
        return totalCompletedTasks;
      case 'cat-lv5':
        return maxCatLevel;
      case 'cat-poly':
        return catsAtLv2Plus;
      case 'cat-sleep3':
        return sleepLevel;
      case 'cat-bal':
        return balancedWeek ? 1 : 0;
      case 'quest-1':
      case 'quest-10':
        return questsCompleted;
      case 'quest-chest':
        return chestsOpened;
      case 'perfect-day':
        return hasPerfectDay ? 1 : 0;
      case 'cons-freeze':
        return freezesCount;
      case 'cons-review':
        return reviewsCount;
      case 'cons-backup':
        return state.lastBackupAt ? 1 : 0;
      case 'cons-custom':
        return customCategoriesCount;
      default:
        return 0;
    }
  };

  return BADGE_DEFINITIONS.map((def) => {
    const rawCurrent = progressForId(def.id);
    const record = state.badges[def.id];
    const unlocked = Boolean(record) || rawCurrent >= def.target;
    const current = Math.min(def.target, rawCurrent);
    const ratio = unlocked ? 1 : Math.max(0, Math.min(1, current / def.target));
    return {
      def,
      record,
      unlocked,
      current,
      target: def.target,
      ratio,
    };
  });
}
