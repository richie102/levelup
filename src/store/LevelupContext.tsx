import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { UndoToastItem } from '../components/ui/UndoToast';
import type {
  AccentKey,
  BadgeRecord,
  Category,
  Completion,
  DailyQuestSet,
  FloatingXpEvent,
  LevelUpEvent,
  NotificationSettings,
  PersistedState,
  RepeatSchedule,
  Settings,
  Task,
  TaskTarget,
  ThemeConfig,
  UserProfileMeta,
  Weekday,
  WeeklyReview,
} from '../types/models';
import { evaluateAllBadges } from '../utils/badges';
import { autoPickCategoryMeta } from '../utils/categoryDefaults';
import { addDays, toLocalDateKey } from '../utils/date';
import { GOAL_PRESETS } from '../utils/onboardingPresets';
import { evaluateQuestProgress, generateDailyQuestSet } from '../utils/quests';
import { getFreezesRemainingForWeek } from '../utils/streaks';
import {
  calculateLevelProgress,
  computeCategoryXp,
  computeGlobalXp,
  isCompletionSatisfied,
} from '../utils/xp';
import {
  DEFAULT_THEME_CONFIG,
  loadPersistedState,
  resetPersistedState,
  savePersistedState,
  validatePersistedState,
} from './storage';

export interface CategoryInput {
  name: string;
  emoji: string;
  accent: AccentKey;
}

export interface TaskInput {
  categoryId: string;
  name: string;
  xp: number;
  schedule: RepeatSchedule;
  target?: TaskTarget;
  reminderTime?: string;
}

interface UndoStackEntry {
  id: string;
  label: string;
  snapshot: PersistedState;
}

interface LevelupContextValue {
  state: PersistedState;
  todayKey: string;
  floatingXpQueue: FloatingXpEvent[];
  levelUpQueue: LevelUpEvent[];
  badgeUnlockQueue: string[];
  unseenBadgeCount: number;
  activeUndoToast: UndoToastItem | null;
  lastPulse: { categoryId: string; ts: number } | null;
  dismissFloatingXp: (id: string) => void;
  dismissLevelUp: () => void;
  consumeBadgeBanner: (badgeId: string) => void;
  markBadgeSeen: (badgeId: string) => void;
  toggleBadgePin: (badgeId: string) => void;
  performUndo: () => void;
  dismissUndoToast: (id: string) => void;
  completeOnboarding: (opts: {
    goalNames: string[];
    streakThreshold: number;
    isReplay: boolean;
  }) => void;
  debugAddXp: (amount: number) => void;
  debugAdvanceDay: () => void;
  debugUnlockBadge: (badgeId: string) => void;
  addCategory: (input: CategoryInput) => string;
  updateCategory: (id: string, patch: Partial<CategoryInput>) => void;
  deleteCategory: (id: string) => void;
  moveCategory: (id: string, direction: 'up' | 'down') => void;
  reorderCategories: (orderedIds: string[]) => void;
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, patch: Partial<TaskInput>) => void;
  deleteTask: (id: string) => void;
  toggleTaskCompletion: (taskId: string, dateKey?: string) => void;
  adjustTaskValue: (taskId: string, delta: number, dateKey?: string) => void;
  saveReflection: (dateKey: string, reflection: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateTheme: (patch: Partial<ThemeConfig>) => void;
  resetTheme: () => void;
  updateProfileMeta: (patch: Partial<UserProfileMeta>) => void;
  applyStreakFreeze: (dateKey: string) => boolean;
  toggleRestDay: (day: Weekday) => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  setDayQuests: (dateKey: string, questSet: DailyQuestSet) => void;
  claimQuestChest: (dateKey: string, bonusXp: number, gotFreeze: boolean, weekKey: string) => void;
  saveWeeklyReview: (review: WeeklyReview) => void;
  recordBackupExport: () => void;
  applyValidatedState: (next: PersistedState) => void;
  exportJson: () => string;
  importJson: (raw: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
}

const LevelupContext = createContext<LevelupContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function LevelupProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const stateRef = useRef<PersistedState>(state);
  stateRef.current = state;
  const [debugDayOffset, setDebugDayOffset] = useState<number>(0);
  const [baseTodayKey, setBaseTodayKey] = useState<string>(() => toLocalDateKey());
  const todayKey =
    debugDayOffset === 0 ? baseTodayKey : addDays(baseTodayKey, debugDayOffset);

  const [floatingXpQueue, setFloatingXpQueue] = useState<FloatingXpEvent[]>([]);
  const [levelUpQueue, setLevelUpQueue] = useState<LevelUpEvent[]>([]);
  const [badgeUnlockQueue, setBadgeUnlockQueue] = useState<string[]>([]);
  const [activeUndoToast, setActiveUndoToast] = useState<UndoToastItem | null>(null);
  const undoStackRef = useRef<UndoStackEntry[]>([]);
  const [lastPulse, setLastPulse] = useState<{ categoryId: string; ts: number } | null>(null);

  // Refresh baseTodayKey at midnight or when tab regains focus
  useEffect(() => {
    const syncDate = () => {
      const next = toLocalDateKey();
      setBaseTodayKey((prev) => (prev === next ? prev : next));
    };
    const interval = window.setInterval(syncDate, 30_000);
    window.addEventListener('focus', syncDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncDate);
    };
  }, []);

  // Ensure today's 3 auto-generated Daily Quests exist (runs at launch, midnight rollover, reset, or import)
  const hasTodayQuests = Boolean(state.quests[todayKey]);
  useEffect(() => {
    if (hasTodayQuests) return;
    const cur = stateRef.current;
    const generated = generateDailyQuestSet(
      todayKey,
      cur.categories,
      cur.tasks,
      cur.completions,
      cur.quests,
      cur.settings.streakThreshold
    );
    setState((prev) => {
      if (prev.quests[todayKey]) return prev;
      return {
        ...prev,
        quests: { ...prev.quests, [todayKey]: generated },
      };
    });
  }, [todayKey, hasTodayQuests]);

  // Request persistent storage so the browser is less likely to evict localStorage
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      navigator.storage.persist().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    savePersistedState(state);
    const theme = state.settings.theme ?? DEFAULT_THEME_CONFIG;
    const root = document.documentElement;
    root.dataset.surfaceMode = theme.mode;

    const s = root.style;
    if (theme.mode === 'light') {
      s.setProperty('--bg-canvas', '#EAECEF');
      s.setProperty('--tile-bg-1', 'rgba(255, 255, 255, 0.94)');
      s.setProperty('--tile-bg-2', 'rgba(244, 246, 249, 0.88)');
      s.setProperty('--tile-border', 'rgba(15, 23, 42, 0.08)');
      s.setProperty('--tile-inset', 'rgba(255, 255, 255, 0.85)');
      s.setProperty('--text-primary', '#111214');
      s.setProperty('--text-secondary', 'rgba(17, 18, 20, 0.58)');
      s.setProperty('--text-unit', 'rgba(17, 18, 20, 0.44)');
      s.setProperty('--pill-bg', '#111214');
      s.setProperty('--pill-fg', '#FFFFFF');
      s.setProperty('--glass-sheen', `rgba(255, 255, 255, ${(0.25 + (theme.glassIntensity / 100) * 0.55).toFixed(2)})`);
    } else if (theme.mode === 'amoled') {
      s.setProperty('--bg-canvas', '#000000');
      s.setProperty('--tile-bg-1', '#111113');
      s.setProperty('--tile-bg-2', '#060607');
      s.setProperty('--tile-border', 'rgba(255, 255, 255, 0.07)');
      s.setProperty('--tile-inset', 'rgba(255, 255, 255, 0.04)');
      s.setProperty('--text-primary', '#F5F5F5');
      s.setProperty('--text-secondary', 'rgba(255, 255, 255, 0.5)');
      s.setProperty('--text-unit', 'rgba(255, 255, 255, 0.4)');
      s.setProperty('--pill-bg', '#F5F5F5');
      s.setProperty('--pill-fg', '#000000');
      s.setProperty('--glass-sheen', `rgba(255, 255, 255, ${(0.015 + (theme.glassIntensity / 100) * 0.1).toFixed(3)})`);
    } else {
      s.setProperty('--bg-canvas', '#0B0B0C');
      s.setProperty('--tile-bg-1', '#1E1E20');
      s.setProperty('--tile-bg-2', '#141415');
      s.setProperty('--tile-border', 'rgba(255, 255, 255, 0.06)');
      s.setProperty('--tile-inset', 'rgba(255, 255, 255, 0.05)');
      s.setProperty('--text-primary', '#F5F5F5');
      s.setProperty('--text-secondary', 'rgba(255, 255, 255, 0.5)');
      s.setProperty('--text-unit', 'rgba(255, 255, 255, 0.4)');
      s.setProperty('--pill-bg', '#F5F5F5');
      s.setProperty('--pill-fg', '#0B0B0C');
      s.setProperty('--glass-sheen', `rgba(255, 255, 255, ${(0.02 + (theme.glassIntensity / 100) * 0.11).toFixed(3)})`);
    }

    s.setProperty('--glass-blur', `${Math.round((theme.glassIntensity / 100) * 28)}px`);
    s.setProperty(
      '--tile-radius',
      theme.cornerStyle === 'sharp' ? '16px' : theme.cornerStyle === 'soft' ? '26px' : '36px'
    );
    s.setProperty('--tile-pad', theme.density === 'compact' ? '16px' : '24px');
    s.setProperty('--grid-gap', theme.density === 'compact' ? '12px' : '20px');
    s.setProperty('--accent-color', theme.accentHex);

    if (theme.fontChoice === 'grotesk') {
      s.setProperty('--font-body', "'Space Grotesk', sans-serif");
      s.setProperty('--font-display', "'Space Grotesk', sans-serif");
    } else if (theme.fontChoice === 'serif') {
      s.setProperty('--font-body', "'Geist', 'Inter Tight', sans-serif");
      s.setProperty('--font-display', "'Instrument Serif', Georgia, serif");
    } else {
      s.setProperty('--font-body', "'Geist', 'Inter Tight', sans-serif");
      s.setProperty('--font-display', "'Geist', 'Inter Tight', sans-serif");
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        theme.mode === 'light' ? '#EAECEF' : theme.mode === 'amoled' ? '#000000' : '#0B0B0C'
      );
    }
  }, [state]);

  const dismissFloatingXp = useCallback((id: string) => {
    setFloatingXpQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissLevelUp = useCallback(() => {
    setLevelUpQueue((prev) => prev.slice(1));
  }, []);

  const consumeBadgeBanner = useCallback((badgeId: string) => {
    setBadgeUnlockQueue((prev) => prev.filter((id) => id !== badgeId));
  }, []);

  const commitStateWithBadges = useCallback(
    (nextState: PersistedState, targetDateKey: string = todayKey): PersistedState => {
      const evaluated = evaluateAllBadges(nextState, targetDateKey);
      const nextBadges: Record<string, BadgeRecord> = { ...nextState.badges };
      const newlyUnlocked: string[] = [];
      const nowIso = new Date().toISOString();

      for (const item of evaluated) {
        if (item.unlocked && !nextBadges[item.def.id]) {
          nextBadges[item.def.id] = {
            unlockedAt: nowIso,
            seen: false,
            pinned: false,
          };
          newlyUnlocked.push(item.def.id);
        }
      }

      const finalized =
        newlyUnlocked.length > 0 ? { ...nextState, badges: nextBadges } : nextState;

      stateRef.current = finalized;
      setState(finalized);

      if (newlyUnlocked.length > 0) {
        setBadgeUnlockQueue((q) => [...q, ...newlyUnlocked]);
      }
      return finalized;
    },
    [todayKey]
  );

  const pushUndo = useCallback((label: string, snapshot: PersistedState) => {
    const id = makeId('undo');
    undoStackRef.current.push({ id, label, snapshot });
    if (undoStackRef.current.length > 20) {
      undoStackRef.current.shift();
    }
    setActiveUndoToast({ id, label });
  }, []);

  const performUndo = useCallback(() => {
    const entry = undoStackRef.current.pop();
    if (!entry) return;
    const restored = entry.snapshot;
    stateRef.current = restored;
    setState(restored);
    setActiveUndoToast(null);
    setLevelUpQueue([]);
    setFloatingXpQueue([]);
    // Remove any pending unlock banners for badges not present in restored snapshot
    setBadgeUnlockQueue((q) => q.filter((id) => Boolean(restored.badges[id])));
  }, []);

  const dismissUndoToast = useCallback((id: string) => {
    setActiveUndoToast((prev) => (prev?.id === id ? null : prev));
  }, []);

  const triggerXpEvents = useCallback(
    (
      prevState: PersistedState,
      nextCompletions: Completion[],
      task: Task,
      wasSatisfied: boolean,
      nowSatisfied: boolean
    ) => {
      if (!wasSatisfied && nowSatisfied) {
        const category = prevState.categories.find((c) => c.id === task.categoryId);
        const accent = category?.accent ?? prevState.settings.themeAccent;
        const badgeId = makeId('xp');

        setLastPulse({ categoryId: task.categoryId, ts: Date.now() });
        setFloatingXpQueue((prev) => [
          ...prev,
          { id: badgeId, xp: task.xp, label: task.name, accent },
        ]);

        const prevGlobalLevel = calculateLevelProgress(
          computeGlobalXp(prevState.tasks, prevState.completions, prevState.quests)
        ).level;
        const nextGlobalLevel = calculateLevelProgress(
          computeGlobalXp(prevState.tasks, nextCompletions, prevState.quests)
        ).level;

        const prevCatLevel = calculateLevelProgress(
          computeCategoryXp(task.categoryId, prevState.tasks, prevState.completions)
        ).level;
        const nextCatLevel = calculateLevelProgress(
          computeCategoryXp(task.categoryId, prevState.tasks, nextCompletions)
        ).level;

        const newEvents: LevelUpEvent[] = [];
        if (nextGlobalLevel > prevGlobalLevel) {
          newEvents.push({
            scope: 'global',
            title:
              nextCatLevel > prevCatLevel && category
                ? `Global & ${category.name}`
                : 'Global Level Up',
            newLevel: nextGlobalLevel,
            accent: prevState.settings.themeAccent,
          });
        } else if (nextCatLevel > prevCatLevel && category) {
          newEvents.push({
            scope: 'category',
            title: `${category.name} Level Up`,
            newLevel: nextCatLevel,
            accent: category.accent,
            emoji: category.emoji,
          });
        }
        if (newEvents.length > 0) {
          setLevelUpQueue((prev) => [...prev, ...newEvents]);
        }
      }
    },
    []
  );

  const addCategory = useCallback(
    (input: CategoryInput): string => {
      const prev = stateRef.current;
      const newId = makeId('cat');
      const maxOrder = prev.categories.reduce((m, c) => Math.max(m, c.order), -1);
      const nextCat: Category = {
        id: newId,
        name: input.name.trim(),
        emoji: input.emoji.trim() || 'target',
        accent: input.accent,
        order: maxOrder + 1,
        createdAt: new Date().toISOString(),
      };
      commitStateWithBadges({
        ...prev,
        categories: [...prev.categories, nextCat],
      });
      return newId;
    },
    [commitStateWithBadges]
  );

  const updateCategory = useCallback((id: string, patch: Partial<CategoryInput>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === id
          ? {
              ...c,
              ...patch,
              name: patch.name !== undefined ? patch.name.trim() : c.name,
            }
          : c
      ),
    }));
  }, []);

  const deleteCategory = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const targetCat = prev.categories.find((c) => c.id === id);
      if (!targetCat) return;
      pushUndo(`Deleted ${targetCat.name}`, prev);

      const deletedTaskIds = new Set(
        prev.tasks.filter((t) => t.categoryId === id).map((t) => t.id)
      );
      const remainingCats = prev.categories
        .filter((c) => c.id !== id)
        .sort((a, b) => a.order - b.order)
        .map((c, idx) => ({ ...c, order: idx }));

      const nextState: PersistedState = {
        ...prev,
        categories: remainingCats,
        tasks: prev.tasks.filter((t) => t.categoryId !== id),
        completions: prev.completions.filter((c) => !deletedTaskIds.has(c.taskId)),
      };
      stateRef.current = nextState;
      setState(nextState);
    },
    [pushUndo]
  );

  const moveCategory = useCallback((id: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const sorted = [...prev.categories].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((c) => c.id === id);
      if (index === -1) return prev;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= sorted.length) return prev;

      const copy = [...sorted];
      const [item] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, item);

      const normalized = copy.map((c, idx) => ({ ...c, order: idx }));
      return { ...prev, categories: normalized };
    });
  }, []);

  const reorderCategories = useCallback((orderedIds: string[]) => {
    setState((prev) => {
      const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
      const nextCategories = prev.categories
        .map((c) => ({
          ...c,
          order: orderMap.get(c.id) ?? c.order,
        }))
        .sort((a, b) => a.order - b.order)
        .map((c, idx) => ({ ...c, order: idx }));
      return { ...prev, categories: nextCategories };
    });
  }, []);

  const addTask = useCallback((input: TaskInput) => {
    setState((prev) => {
      const catTasks = prev.tasks.filter(
        (t) => t.categoryId === input.categoryId && !t.archivedAt
      );
      const maxOrder = catTasks.reduce((m, t) => Math.max(m, t.order), -1);
      const newTask: Task = {
        id: makeId('task'),
        categoryId: input.categoryId,
        name: input.name.trim(),
        xp: Math.max(1, Math.round(input.xp)),
        schedule: input.schedule,
        target: input.target,
        reminderTime: input.reminderTime,
        order: maxOrder + 1,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, tasks: [...prev.tasks, newTask] };
    });
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<TaskInput>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== id) return t;
        return {
          ...t,
          categoryId: patch.categoryId ?? t.categoryId,
          name: patch.name !== undefined ? patch.name.trim() : t.name,
          xp: patch.xp !== undefined ? Math.max(1, Math.round(patch.xp)) : t.xp,
          schedule: patch.schedule ?? t.schedule,
          target: 'target' in patch ? patch.target : t.target,
          reminderTime: 'reminderTime' in patch ? patch.reminderTime : t.reminderTime,
        };
      }),
    }));
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const targetTask = prev.tasks.find((t) => t.id === id);
      if (!targetTask) return;
      pushUndo('Task deleted', prev);

      const hasPastCompletions = prev.completions.some(
        (c) => c.taskId === id && c.date < todayKey && c.value > 0
      );
      const nextState: PersistedState = hasPastCompletions
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === id ? { ...t, archivedAt: new Date().toISOString() } : t
            ),
            completions: prev.completions.filter(
              (c) => !(c.taskId === id && c.date === todayKey)
            ),
          }
        : {
            ...prev,
            tasks: prev.tasks.filter((t) => t.id !== id),
            completions: prev.completions.filter((c) => c.taskId !== id),
          };
      stateRef.current = nextState;
      setState(nextState);
    },
    [pushUndo, todayKey]
  );

  const upsertCompletionValue = useCallback(
    (taskId: string, dateKey: string, computeNextValue: (current: number, task: Task) => number) => {
      const prev = stateRef.current;
      const task = prev.tasks.find((t) => t.id === taskId);
      if (!task) return;

      const existingIndex = prev.completions.findIndex(
        (c) => c.taskId === taskId && c.date === dateKey
      );
      const currentValue = existingIndex >= 0 ? prev.completions[existingIndex].value : 0;
      const nextValue = Math.max(0, computeNextValue(currentValue, task));

      if (nextValue === currentValue) return;

      const wasSatisfied = isCompletionSatisfied(task, currentValue);
      const nowSatisfied = isCompletionSatisfied(task, nextValue);
      const existingCompletedAt =
        existingIndex >= 0 ? prev.completions[existingIndex].completedAt : undefined;
      const nextCompletedAt = nowSatisfied
        ? existingCompletedAt ?? new Date().toISOString()
        : undefined;

      const nextCompletions = [...prev.completions];
      if (nextValue === 0) {
        if (existingIndex >= 0) nextCompletions.splice(existingIndex, 1);
      } else if (existingIndex >= 0) {
        nextCompletions[existingIndex] = {
          taskId,
          date: dateKey,
          value: nextValue,
          completedAt: nextCompletedAt,
        };
      } else {
        nextCompletions.push({
          taskId,
          date: dateKey,
          value: nextValue,
          completedAt: nextCompletedAt,
        });
      }

      const prevStateForXp: PersistedState = prev;
      let nextQuests = prev.quests;
      const currentQuestSet = prev.quests[dateKey];
      const newlyCompletedQuests: { title: string; xp: number }[] = [];

      if (currentQuestSet) {
        let changed = false;
        const updatedItems = currentQuestSet.items.map((q) => {
          if (q.completedAt) return q;
          const evaluated = evaluateQuestProgress(
            q,
            dateKey,
            prev.tasks,
            nextCompletions,
            prev.settings.streakThreshold
          );
          if (evaluated.isCompleted) {
            changed = true;
            newlyCompletedQuests.push({ title: q.title, xp: q.xp });
            return { ...q, completedAt: new Date().toISOString() };
          }
          return q;
        });
        if (changed) {
          nextQuests = {
            ...prev.quests,
            [dateKey]: { ...currentQuestSet, items: updatedItems },
          };
        }
      }

      const undoLabel =
        !wasSatisfied && nowSatisfied
          ? 'Task completed'
          : wasSatisfied && !nowSatisfied
            ? 'Task unchecked'
            : 'Task updated';
      pushUndo(undoLabel, prev);

      const nextState: PersistedState = {
        ...prev,
        completions: nextCompletions,
        quests: nextQuests,
      };
      commitStateWithBadges(nextState, dateKey);
      triggerXpEvents(prevStateForXp, nextCompletions, task, wasSatisfied, nowSatisfied);

      if (newlyCompletedQuests.length > 0) {
        setFloatingXpQueue((q) => [
          ...q,
          ...newlyCompletedQuests.map((item) => ({
            id: makeId('qxp'),
            xp: item.xp,
            label: `Quest: ${item.title}`,
            accent: 'emerald' as const,
          })),
        ]);
      }
    },
    [commitStateWithBadges, pushUndo, triggerXpEvents]
  );

  const toggleTaskCompletion = useCallback(
    (taskId: string, dateKey: string = todayKey) => {
      upsertCompletionValue(taskId, dateKey, (current, task) => {
        if (task.target) {
          return current >= task.target.goal ? 0 : task.target.goal;
        }
        return current >= 1 ? 0 : 1;
      });
    },
    [todayKey, upsertCompletionValue]
  );

  const adjustTaskValue = useCallback(
    (taskId: string, delta: number, dateKey: string = todayKey) => {
      upsertCompletionValue(taskId, dateKey, (current) => Math.max(0, current + delta));
    },
    [todayKey, upsertCompletionValue]
  );

  const saveReflection = useCallback((dateKey: string, reflection: string) => {
    setState((prev) => ({
      ...prev,
      dayLogs: {
        ...prev.dayLogs,
        [dateKey]: {
          date: dateKey,
          reflection: reflection.trim(),
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        streakThreshold:
          patch.streakThreshold !== undefined
            ? Math.min(100, Math.max(1, Math.round(patch.streakThreshold)))
            : prev.settings.streakThreshold,
      },
    }));
  }, []);

  const updateTheme = useCallback((patch: Partial<ThemeConfig>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: {
          ...(prev.settings.theme ?? DEFAULT_THEME_CONFIG),
          ...patch,
        },
      },
    }));
  }, []);

  const resetTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: { ...DEFAULT_THEME_CONFIG },
      },
    }));
  }, []);

  const updateProfileMeta = useCallback((patch: Partial<UserProfileMeta>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        profileMeta: {
          ...prev.settings.profileMeta,
          ...patch,
        },
      },
    }));
  }, []);

  const exportJson = useCallback(() => {
    const nextBackup = new Date().toISOString();
    const prev = stateRef.current;
    const finalized = commitStateWithBadges({ ...prev, lastBackupAt: nextBackup });
    return JSON.stringify(finalized, null, 2);
  }, [commitStateWithBadges]);

  const recordBackupExport = useCallback(() => {
    const prev = stateRef.current;
    commitStateWithBadges({ ...prev, lastBackupAt: new Date().toISOString() });
  }, [commitStateWithBadges]);

  const applyValidatedState = useCallback((next: PersistedState) => {
    undoStackRef.current = [];
    setActiveUndoToast(null);
    setState(next);
  }, []);

  const applyStreakFreeze = useCallback(
    (dateKey: string): boolean => {
      const prev = stateRef.current;
      if (prev.freezesUsed[dateKey]) return false;
      const rem = getFreezesRemainingForWeek(prev.freezesUsed, prev.bonusFreezesByWeek, dateKey);
      if (rem <= 0) return false;
      pushUndo('Streak freeze used', prev);
      commitStateWithBadges({
        ...prev,
        freezesUsed: { ...prev.freezesUsed, [dateKey]: true },
      });
      return true;
    },
    [commitStateWithBadges, pushUndo]
  );

  const toggleRestDay = useCallback((day: Weekday) => {
    setState((prev) => {
      const exists = prev.restDays.includes(day);
      const restDays = exists
        ? prev.restDays.filter((d) => d !== day)
        : [...prev.restDays, day];
      return { ...prev, restDays };
    });
  }, []);

  const updateNotificationSettings = useCallback(
    (patch: Partial<NotificationSettings>) => {
      setState((prev) => ({
        ...prev,
        notificationSettings: { ...prev.notificationSettings, ...patch },
      }));
    },
    []
  );

  const setDayQuests = useCallback((dateKey: string, questSet: DailyQuestSet) => {
    setState((prev) => ({
      ...prev,
      quests: { ...prev.quests, [dateKey]: questSet },
    }));
  }, []);

  const claimQuestChest = useCallback(
    (dateKey: string, bonusXp: number, gotFreeze: boolean, weekKey: string) => {
      const prev = stateRef.current;
      const existing = prev.quests[dateKey];
      if (!existing || existing.chestClaimed) return;

      const nextQuests: Record<string, DailyQuestSet> = {
        ...prev.quests,
        [dateKey]: {
          ...existing,
          chestClaimed: true,
          chestBonusXp: bonusXp,
          chestGotFreeze: gotFreeze,
        },
      };

      const nextBonus = gotFreeze
        ? {
            ...prev.bonusFreezesByWeek,
            [weekKey]: (prev.bonusFreezesByWeek[weekKey] ?? 0) + 1,
          }
        : prev.bonusFreezesByWeek;

      const prevLvl = calculateLevelProgress(
        computeGlobalXp(prev.tasks, prev.completions, prev.quests)
      ).level;
      const nextLvl = calculateLevelProgress(
        computeGlobalXp(prev.tasks, prev.completions, nextQuests)
      ).level;

      const nextState: PersistedState = {
        ...prev,
        quests: nextQuests,
        bonusFreezesByWeek: nextBonus,
      };
      commitStateWithBadges(nextState, dateKey);

      setFloatingXpQueue((q) => [
        ...q,
        {
          id: makeId('xp'),
          xp: bonusXp,
          label: gotFreeze ? 'Quest Chest + Freeze' : 'Quest Chest',
          accent: 'emerald',
        },
      ]);

      if (nextLvl > prevLvl) {
        setLevelUpQueue((q) => [
          ...q,
          {
            scope: 'global',
            title: 'Global Level Up',
            newLevel: nextLvl,
            accent: prev.settings.themeAccent,
          },
        ]);
      }
    },
    []
  );

  const saveWeeklyReview = useCallback(
    (review: WeeklyReview) => {
      const prev = stateRef.current;
      commitStateWithBadges({
        ...prev,
        reviews: { ...prev.reviews, [review.weekKey]: review },
      });
    },
    [commitStateWithBadges]
  );

  const markBadgeSeen = useCallback((badgeId: string) => {
    setState((prev) => {
      const rec = prev.badges[badgeId];
      if (!rec || rec.seen) return prev;
      return {
        ...prev,
        badges: { ...prev.badges, [badgeId]: { ...rec, seen: true } },
      };
    });
  }, []);

  const toggleBadgePin = useCallback((badgeId: string) => {
    setState((prev) => {
      const rec = prev.badges[badgeId];
      if (!rec) return prev;
      if (rec.pinned) {
        return {
          ...prev,
          badges: { ...prev.badges, [badgeId]: { ...rec, pinned: false } },
        };
      }
      const pinnedCount = Object.values(prev.badges).filter((b) => b.pinned).length;
      if (pinnedCount >= 3) return prev;
      return {
        ...prev,
        badges: { ...prev.badges, [badgeId]: { ...rec, pinned: true, seen: true } },
      };
    });
  }, []);

  const completeOnboarding = useCallback(
    ({
      goalNames,
      streakThreshold,
      isReplay,
    }: {
      goalNames: string[];
      streakThreshold: number;
      isReplay: boolean;
    }) => {
      const prev = stateRef.current;
      const nowIso = new Date().toISOString();
      const existingNames = new Set(
        prev.categories.map((c) => c.name.trim().toLowerCase())
      );

      const baseCats = isReplay ? [...prev.categories] : [];
      const baseTasks = isReplay ? [...prev.tasks] : [];
      let nextOrder = baseCats.reduce((m, c) => Math.max(m, c.order), -1) + 1;

      for (const name of goalNames) {
        const clean = name.trim();
        if (!clean) continue;
        if (isReplay && existingNames.has(clean.toLowerCase())) continue;

        const preset = GOAL_PRESETS.find(
          (p) => p.name.toLowerCase() === clean.toLowerCase()
        );
        const autoMeta = autoPickCategoryMeta(clean, nextOrder);
        const catId = preset && !baseCats.some((c) => c.id === preset.id) ? preset.id : makeId('cat');

        baseCats.push({
          id: catId,
          name: clean,
          emoji: preset?.iconKey ?? autoMeta.emoji,
          accent: preset?.accent ?? autoMeta.accent,
          order: nextOrder,
          createdAt: nowIso,
        });
        nextOrder += 1;

        const starterDefs = preset?.starterTasks ?? [
          { name: `${clean} Session`, xp: 15, schedule: { type: 'daily' as const } },
          { name: `Quick ${clean} Check-in`, xp: 10, schedule: { type: 'daily' as const } },
        ];

        starterDefs.forEach((st, idx) => {
          baseTasks.push({
            id: makeId('task'),
            categoryId: catId,
            name: st.name,
            xp: st.xp,
            schedule: st.schedule,
            target: st.target,
            order: idx,
            createdAt: nowIso,
          });
        });
      }

      const nextQuests = isReplay
        ? prev.quests
        : {
            [todayKey]: generateDailyQuestSet(
              todayKey,
              baseCats,
              baseTasks,
              [],
              {},
              streakThreshold
            ),
          };

      const nextState: PersistedState = {
        ...prev,
        categories: baseCats,
        tasks: baseTasks,
        quests: nextQuests,
        onboardingDone: true,
        settings: {
          ...prev.settings,
          streakThreshold,
        },
      };
      commitStateWithBadges(nextState);
    },
    [commitStateWithBadges, todayKey]
  );

  const debugAddXp = useCallback(
    (amount: number) => {
      const prev = stateRef.current;
      const catId = prev.categories[0]?.id ?? 'cat-extra';
      const taskId = makeId('dbg-task');
      const nowIso = new Date().toISOString();
      const dbgTask: Task = {
        id: taskId,
        categoryId: catId,
        name: `Debug +${amount} XP`,
        xp: amount,
        schedule: { type: 'daily' },
        order: 99,
        createdAt: nowIso,
        archivedAt: nowIso, // Hidden from checklist, preserved in XP history
      };
      const nextTasks = [...prev.tasks, dbgTask];
      const nextCompletions = [
        ...prev.completions,
        { taskId, date: todayKey, value: 1, completedAt: nowIso },
      ];
      const nextState: PersistedState = {
        ...prev,
        tasks: nextTasks,
        completions: nextCompletions,
      };
      commitStateWithBadges(nextState, todayKey);
      triggerXpEvents(prev, nextCompletions, dbgTask, false, true);
    },
    [commitStateWithBadges, todayKey, triggerXpEvents]
  );

  const debugAdvanceDay = useCallback(() => {
    setDebugDayOffset((d) => d + 1);
  }, []);

  const debugUnlockBadge = useCallback((badgeId: string) => {
    const prev = stateRef.current;
    if (prev.badges[badgeId]) return;
    const nextState: PersistedState = {
      ...prev,
      badges: {
        ...prev.badges,
        [badgeId]: {
          unlockedAt: new Date().toISOString(),
          seen: false,
          pinned: false,
        },
      },
    };
    stateRef.current = nextState;
    setState(nextState);
    setBadgeUnlockQueue((q) => [...q, badgeId]);
  }, []);

  const unseenBadgeCount = Object.values(state.badges).filter((b) => !b.seen).length;

  const importJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw);
      const result = validatePersistedState(parsed);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      setState(result.state);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  }, []);

  const resetAllData = useCallback(() => {
    undoStackRef.current = [];
    setActiveUndoToast(null);
    setBadgeUnlockQueue([]);
    setDebugDayOffset(0);
    const fresh = resetPersistedState();
    setState(fresh);
    setFloatingXpQueue([]);
    setLevelUpQueue([]);
  }, []);

  return (
    <LevelupContext.Provider
      value={{
        state,
        todayKey,
        floatingXpQueue,
        levelUpQueue,
        badgeUnlockQueue,
        unseenBadgeCount,
        activeUndoToast,
        lastPulse,
        dismissFloatingXp,
        dismissLevelUp,
        consumeBadgeBanner,
        markBadgeSeen,
        toggleBadgePin,
        performUndo,
        dismissUndoToast,
        completeOnboarding,
        debugAddXp,
        debugAdvanceDay,
        debugUnlockBadge,
        addCategory,
        updateCategory,
        deleteCategory,
        moveCategory,
        reorderCategories,
        addTask,
        updateTask,
        deleteTask,
        toggleTaskCompletion,
        adjustTaskValue,
        saveReflection,
        updateSettings,
        updateTheme,
        resetTheme,
        updateProfileMeta,
        applyStreakFreeze,
        toggleRestDay,
        updateNotificationSettings,
        setDayQuests,
        claimQuestChest,
        saveWeeklyReview,
        recordBackupExport,
        applyValidatedState,
        exportJson,
        importJson,
        resetAllData,
      }}
    >
      {children}
    </LevelupContext.Provider>
  );
}

export function useLevelup(): LevelupContextValue {
  const ctx = useContext(LevelupContext);
  if (!ctx) {
    throw new Error('useLevelup must be used inside LevelupProvider');
  }
  return ctx;
}
