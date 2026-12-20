import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Bell, CalendarRange, MoonStar, Plus, X } from 'lucide-react';
import { useDerivedStats } from '../../hooks/useDerivedStats';
import { useNotificationScheduler } from '../../hooks/useNotificationScheduler';
import { useLevelup } from '../../store/LevelupContext';
import type { Category, Task } from '../../types/models';
import { autoPickCategoryMeta } from '../../utils/categoryDefaults';
import { addDays, formatDisplayDate, formatShortDay, getMondayWeekKey, parseLocalDateKey } from '../../utils/date';
import { evaluateDayCompletion } from '../../utils/streaks';
import { computeWeeklyReviewSnapshot } from '../../utils/weeklyReview';
import { buildCompletionLookup } from '../../utils/xp';
import { evaluateQuestProgress } from '../../utils/quests';
import { CategoryModal } from '../categories/CategoryModal';
import { TaskModal } from '../categories/TaskModal';
import { WeeklyReviewModal } from '../progress/WeeklyReviewModal';
import { CategoryExpandedView } from './CategoryExpandedView';
import { CategorySummaryTile } from './CategorySummaryTile';
import { DailyQuestsTile } from './DailyQuestsTile';
import { DaySummaryModal } from './DaySummaryModal';
import { FreezeModal } from './FreezeModal';
import { GhostAddTile } from './GhostAddTile';
import { LevelHeroTile, StreakHeroTile } from './HeroWidgets';
import { NewTaskSheet } from './NewTaskSheet';

function getCurrentWeekKeys(todayKey: string): { date: string; label: string }[] {
  const date = parseLocalDateKey(todayKey);
  const day = date.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const mondayKey = addDays(todayKey, diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mondayKey, i);
    return { date: d, label: formatShortDay(d).slice(0, 1) };
  });
}

export function TodayScreen() {
  const {
    state,
    todayKey,
    lastPulse,
    toggleTaskCompletion,
    adjustTaskValue,
    saveReflection,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    addTask,
    updateTask,
    deleteTask,
    applyStreakFreeze,
    claimQuestChest,
  } = useLevelup();
  const {
    profile,
    sortedCategories,
    todayCategorySummaries,
    todayTotal,
    todayXp,
    todaySummary,
    freezesRemaining,
    freezableMissedDate,
  } = useDerivedStats();
  const { missedReminders, dismissMissed } = useNotificationScheduler();

  const [summaryOpen, setSummaryOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskCategoryId, setNewTaskCategoryId] = useState<string | undefined>(undefined);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [wiggleMode, setWiggleMode] = useState(false);
  const [justCreatedCatId, setJustCreatedCatId] = useState<string | null>(null);
  const [customizingCategory, setCustomizingCategory] = useState<Category | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [freezeModalState, setFreezeModalState] = useState<{
    open: boolean;
    dateKey: string;
    isAuto: boolean;
  }>({ open: false, dateKey: todayKey, isAuto: false });
  const [sundayReviewOpen, setSundayReviewOpen] = useState(false);
  const [sundayBannerDismissed, setSundayBannerDismissed] = useState(false);
  const promptedMissedDateRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      freezableMissedDate &&
      promptedMissedDateRef.current !== freezableMissedDate
    ) {
      promptedMissedDateRef.current = freezableMissedDate;
      setFreezeModalState({
        open: true,
        dateKey: freezableMissedDate,
        isAuto: true,
      });
    }
  }, [freezableMissedDate]);

  const draggingCatId = useRef<string | null>(null);

  const completionMap = useMemo(
    () => buildCompletionLookup(state.completions),
    [state.completions]
  );

  const weekDots = useMemo(() => {
    return getCurrentWeekKeys(todayKey).map((item) => {
      const evalRes = evaluateDayCompletion(
        item.date,
        state.tasks,
        completionMap,
        state.settings.streakThreshold,
        state.freezesUsed,
        state.restDays
      );
      return {
        ...item,
        isToday: item.date === todayKey,
        qualified: evalRes.qualified,
        frozen: evalRes.frozen,
        restDay: evalRes.restDay,
      };
    });
  }, [
    completionMap,
    state.tasks,
    state.settings.streakThreshold,
    state.freezesUsed,
    state.restDays,
    todayKey,
  ]);

  const currentWeekKey = getMondayWeekKey(todayKey);
  const currentWeekBonus = state.bonusFreezesByWeek[currentWeekKey] ?? 0;
  const nowDate = new Date();
  const isSundayEvening = nowDate.getDay() === 0 && nowDate.getHours() >= 18;
  const showSundayReviewPrompt =
    isSundayEvening && !state.reviews[currentWeekKey] && !sundayBannerDismissed;
  const reviewSnapshot = useMemo(
    () => computeWeeklyReviewSnapshot(state, todayKey, currentWeekKey),
    [state, todayKey, currentWeekKey]
  );

  const todayQuestSet = state.quests[todayKey];
  const evaluatedQuests = useMemo(() => {
    if (!todayQuestSet) return [];
    return todayQuestSet.items.map((q) =>
      evaluateQuestProgress(
        q,
        todayKey,
        state.tasks,
        state.completions,
        state.settings.streakThreshold
      )
    );
  }, [todayQuestSet, todayKey, state.tasks, state.completions, state.settings.streakThreshold]);

  const streakAtRisk =
    profile.overallStreak > 0 && !todaySummary.streakQualified && todayTotal > 0;

  const expandedGroup =
    todayCategorySummaries.find((g) => g.category.id === expandedCatId) ?? null;

  const handleQuickCreateCategory = (name: string) => {
    const meta = autoPickCategoryMeta(name, sortedCategories.length);
    const id = addCategory({ name, ...meta });
    setJustCreatedCatId(id);
    window.setTimeout(() => {
      setJustCreatedCatId((prev) => (prev === id ? null : prev));
    }, 10_000);
  };

  const handleDragOverSwap = (targetId: string) => {
    const sourceId = draggingCatId.current;
    if (!sourceId || sourceId === targetId) return;
    const ids = sortedCategories.map((c) => c.id);
    const fromIdx = ids.indexOf(sourceId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...ids];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    reorderCategories(copy);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between px-1">
        <div>
          <p className="text-xs text-white/45">{formatDisplayDate(todayKey)}</p>
          <h1 className="text-2xl font-medium tracking-tight text-[#F5F5F5]">
            Levelup
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {wiggleMode ? (
            <button
              type="button"
              onClick={() => setWiggleMode(false)}
              className="primary-pill-btn px-4 py-2 transition active:scale-95"
            >
              Done
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setWiggleMode(true)}
                className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-white/55 transition hover:text-white"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setSummaryOpen(true)}
                aria-label="End of day summary"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/75 transition hover:text-white active:scale-95"
              >
                <MoonStar size={16} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewTaskCategoryId(undefined);
                  setNewTaskOpen(true);
                }}
                aria-label="New task"
                className="primary-pill-btn flex h-9 items-center gap-1 px-3.5 transition active:scale-95"
              >
                <Plus size={14} strokeWidth={2} />
                <span>New</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Missed reminders in-app fallback banner */}
      {missedReminders.length > 0 && (
        <div className="widget-tile flex items-center justify-between gap-3 rounded-[24px] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Bell size={15} strokeWidth={1.5} className="shrink-0 text-[#4C8DFF]" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                You missed {missedReminders.length} reminder{missedReminders.length > 1 ? 's' : ''}
              </p>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {missedReminders.map((m) => m.title).join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissMissed}
            aria-label="Dismiss missed reminders"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-white"
          >
            <X size={13} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Sunday Evening Weekly Review Prompt */}
      {showSundayReviewPrompt && (
        <div className="widget-tile flex items-center justify-between gap-3 rounded-[24px] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <CalendarRange size={16} strokeWidth={1.5} className="shrink-0 text-[#3DDC97]" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Sunday Weekly Review ready
              </p>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {reviewSnapshot.weekScorePct}% score · {reviewSnapshot.xpEarned} XP this week
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSundayReviewOpen(true)}
              className="primary-pill-btn px-3.5 py-1.5 text-xs"
            >
              Review
            </button>
            <button
              type="button"
              onClick={() => setSundayBannerDismissed(true)}
              aria-label="Dismiss review prompt"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-white/55"
            >
              <X size={12} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}

      {/* Top Hero Row + Decluttered Category Tiles (20px gaps, max two tile sizes) */}
      <div className="widget-grid-density grid grid-cols-2">
        <LevelHeroTile
          level={profile.level}
          currentXp={profile.currentLevelXp}
          nextXp={profile.nextLevelXp}
          progressPct={profile.progressPct}
          todayXp={todayXp}
          index={0}
        />

        <StreakHeroTile
          streak={profile.overallStreak}
          weekDots={weekDots}
          atRisk={streakAtRisk}
          freezesLeft={freezesRemaining}
          totalWeeklyFreezes={2 + currentWeekBonus}
          onOpenFreeze={() =>
            setFreezeModalState({
              open: true,
              dateKey: freezableMissedDate ?? todayKey,
              isAuto: Boolean(freezableMissedDate),
            })
          }
          index={1}
        />

        {todayQuestSet && (
          <DailyQuestsTile
            questSet={todayQuestSet}
            evaluated={evaluatedQuests}
            onClaimChest={() => {
              const bonusXp = 25 + Math.min(25, (profile.level - 1) * 5);
              const gotFreeze = Math.random() < 0.5;
              claimQuestChest(
                todayKey,
                bonusXp,
                gotFreeze,
                getMondayWeekKey(todayKey)
              );
            }}
          />
        )}

        {todayCategorySummaries.map((group, idx) => (
          <CategorySummaryTile
            key={group.category.id}
            group={group}
            index={idx + 2}
            wiggleMode={wiggleMode}
            justCreated={justCreatedCatId === group.category.id}
            lastPulse={lastPulse}
            onExpand={() => setExpandedCatId(group.category.id)}
            onEnterWiggle={() => setWiggleMode(true)}
            onDelete={() => deleteCategory(group.category.id)}
            onCustomize={() => setCustomizingCategory(group.category)}
            onDragStartReorder={(id) => {
              draggingCatId.current = id;
            }}
            onDragOverReorder={handleDragOverSwap}
            onDragEndReorder={() => {
              draggingCatId.current = null;
            }}
          />
        ))}

        <GhostAddTile onCreateCategory={handleQuickCreateCategory} />
      </div>

      {/* Expanded Category View (shared-element layoutId) */}
      <AnimatePresence>
        {expandedGroup && (
          <CategoryExpandedView
            group={expandedGroup}
            allCategoryTasks={state.tasks.filter(
              (t) => t.categoryId === expandedGroup.category.id && !t.archivedAt
            )}
            onClose={() => setExpandedCatId(null)}
            onToggleTask={(id) => toggleTaskCompletion(id, todayKey)}
            onAdjustTask={(id, delta) => adjustTaskValue(id, delta, todayKey)}
            onAddTask={() => {
              setNewTaskCategoryId(expandedGroup.category.id);
              setNewTaskOpen(true);
            }}
            onEditTask={(task) => setEditingTask(task)}
            onDeleteTask={(id) => deleteTask(id)}
            onCustomize={() => setCustomizingCategory(expandedGroup.category)}
          />
        )}
      </AnimatePresence>

      <DaySummaryModal
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        summary={todaySummary}
        streakThreshold={state.settings.streakThreshold}
        onSaveReflection={saveReflection}
      />

      <NewTaskSheet
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        categories={sortedCategories}
        initialCategoryId={newTaskCategoryId}
        onCreateTask={addTask}
      />

      <CategoryModal
        open={Boolean(customizingCategory)}
        onClose={() => setCustomizingCategory(null)}
        initial={customizingCategory}
        onSave={(data) => {
          if (customizingCategory) {
            updateCategory(customizingCategory.id, data);
          }
        }}
      />

      <TaskModal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        categoryId={editingTask?.categoryId ?? ''}
        initial={editingTask}
        onSave={(data) => {
          if (editingTask) {
            updateTask(editingTask.id, data);
          }
        }}
      />

      <FreezeModal
        open={freezeModalState.open}
        onClose={() => setFreezeModalState((s) => ({ ...s, open: false }))}
        targetDateKey={freezeModalState.dateKey}
        freezesRemaining={freezesRemaining}
        isAlreadyFrozen={Boolean(state.freezesUsed[freezeModalState.dateKey])}
        isAutoPrompt={freezeModalState.isAuto}
        onApplyFreeze={applyStreakFreeze}
      />

      <WeeklyReviewModal
        open={sundayReviewOpen}
        onClose={() => setSundayReviewOpen(false)}
        snapshot={reviewSnapshot}
      />
    </div>
  );
}
