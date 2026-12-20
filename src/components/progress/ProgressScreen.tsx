import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarRange } from 'lucide-react';
import { useDerivedStats } from '../../hooks/useDerivedStats';
import { useLevelup } from '../../store/LevelupContext';
import { formatDisplayDate } from '../../utils/date';
import {
  computeCategoryCompletionSeries,
  computeHeatmapCells,
  computeXpTimeline,
} from '../../utils/stats';
import { computeWeeklyReviewSnapshot } from '../../utils/weeklyReview';
import { RollingNumber } from '../ui/RollingNumber';
import { CategoryChart } from './CategoryChart';
import { StreakHeatmap } from './StreakHeatmap';
import { WeeklyReviewModal } from './WeeklyReviewModal';
import { XpChart } from './XpChart';

export function ProgressScreen() {
  const { state, todayKey } = useLevelup();
  const { profile } = useDerivedStats();
  const [range, setRange] = useState<'week' | 'month'>('week');
  const [subTab, setSubTab] = useState<'stats' | 'reviews'>('stats');
  const [reviewOpen, setReviewOpen] = useState(false);
  const days = range === 'week' ? 7 : 30;

  const reviewSnapshot = useMemo(
    () => computeWeeklyReviewSnapshot(state, todayKey),
    [state, todayKey]
  );

  const pastReviews = useMemo(
    () =>
      Object.values(state.reviews).sort((a, b) =>
        b.weekKey.localeCompare(a.weekKey)
      ),
    [state.reviews]
  );

  const categoryData = useMemo(
    () =>
      computeCategoryCompletionSeries(
        state.categories,
        state.tasks,
        state.completions,
        days,
        () => '#3DDC97',
        todayKey
      ),
    [state.categories, state.tasks, state.completions, days, todayKey]
  );

  const xpData = useMemo(
    () => computeXpTimeline(state.tasks, state.completions, days, todayKey, state.quests),
    [state.tasks, state.completions, days, todayKey, state.quests]
  );

  const heatmapCells = useMemo(
    () =>
      computeHeatmapCells(
        state.tasks,
        state.completions,
        state.settings.streakThreshold,
        91,
        todayKey,
        state.freezesUsed,
        state.restDays
      ),
    [
      state.tasks,
      state.completions,
      state.settings.streakThreshold,
      todayKey,
      state.freezesUsed,
      state.restDays,
    ]
  );

  const reflections = useMemo(
    () =>
      Object.values(state.dayLogs)
        .filter((log) => log.reflection.trim().length > 0)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.dayLogs]
  );

  return (
    <div className="space-y-3.5">
      <header className="flex items-center justify-between px-1 pb-0.5">
        <div>
          <p className="text-xs text-white/45">Analytics & history</p>
          <h1 className="text-2xl font-medium tracking-tight text-[#F5F5F5]">
            Progress
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
            {(['stats', 'reviews'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSubTab(tab)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition ${
                  subTab === tab
                    ? 'primary-pill-btn'
                    : 'text-white/50 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Weekly Review Launch Tile */}
      <section className="widget-tile flex items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <CalendarRange size={18} strokeWidth={1.5} className="text-[var(--accent-color)]" />
          <div>
            <p className="text-sm font-medium text-[#F5F5F5]">Weekly Review</p>
            <p className="text-xs text-white/45">
              {reviewSnapshot.weekScorePct}% score · {reviewSnapshot.xpEarned} XP this week
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setReviewOpen(true)}
          className="primary-pill-btn px-4 py-2 text-xs transition active:scale-95"
        >
          Open
        </button>
      </section>

      {subTab === 'reviews' ? (
        <section className="widget-tile space-y-3 p-5">
          <h2 className="text-sm font-medium text-[#F5F5F5]">Past Reviews</h2>
          {pastReviews.length === 0 ? (
            <p className="py-4 text-xs text-white/40">
              No weekly reviews saved yet. Open Weekly Review above to save this week.
            </p>
          ) : (
            <ul className="space-y-3">
              {pastReviews.map((rev) => {
                const weakCat = state.categories.find(
                  (c) => c.id === rev.weakestCategoryId
                );
                return (
                  <li
                    key={rev.weekKey}
                    className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/50">
                        Week of {formatDisplayDate(rev.weekKey)}
                      </span>
                      <span className="text-xs font-medium text-[#3DDC97]">
                        {rev.weekScorePct}% · +{rev.xpEarned} XP
                      </span>
                    </div>
                    {rev.proudNote && (
                      <p className="text-sm text-[#F5F5F5]">&ldquo;{rev.proudNote}&rdquo;</p>
                    )}
                    {weakCat && (
                      <p className="text-[11px] text-white/40">
                        Focus: {weakCat.name}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <>
          <div className="flex justify-end">
            <div className="flex rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
              {(['week', 'month'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRange(mode)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                    range === mode
                      ? 'bg-[#F5F5F5] text-[#0B0B0C]'
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  {mode === 'week' ? 'Weekly' : 'Monthly'}
                </button>
              ))}
            </div>
          </div>

      <div className="grid grid-cols-3 gap-2.5">
        <motion.section
          whileTap={{ scale: 0.97 }}
          className="widget-tile p-4 text-center"
        >
          <p className="text-xs text-white/45">Level</p>
          <RollingNumber value={profile.level} className="hero-num mt-1 text-4xl" />
        </motion.section>

        <motion.section
          whileTap={{ scale: 0.97 }}
          className="widget-tile p-4 text-center"
        >
          <p className="text-xs text-white/45">Streak</p>
          <div className="mt-1 flex items-baseline justify-center gap-0.5">
            <RollingNumber value={profile.overallStreak} className="hero-num text-4xl" />
            <span className="hero-unit text-xs">d</span>
          </div>
        </motion.section>

        <motion.section
          whileTap={{ scale: 0.97 }}
          className="widget-tile p-4 text-center"
        >
          <p className="text-xs text-white/45">Best</p>
          <div className="mt-1 flex items-baseline justify-center gap-0.5">
            <RollingNumber value={profile.bestStreak} className="hero-num text-4xl" />
            <span className="hero-unit text-xs">d</span>
          </div>
        </motion.section>
      </div>

      <section className="widget-tile space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#F5F5F5]">XP Wave</h2>
          <span className="text-xs text-white/45">Last {days} days</span>
        </div>
        <XpChart data={xpData} />
      </section>

      <section className="widget-tile space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#F5F5F5]">Category Completion</h2>
          <span className="text-xs text-white/45">Last {days} days</span>
        </div>
        <CategoryChart data={categoryData} />
      </section>

      <section className="widget-tile space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#F5F5F5]">Streak Calendar</h2>
          <span className="text-xs text-white/45">13 weeks</span>
        </div>
        <StreakHeatmap cells={heatmapCells} />
      </section>

      <section className="widget-tile space-y-3 p-5">
        <h2 className="text-sm font-medium text-[#F5F5F5]">Reflections</h2>
        {reflections.length === 0 ? (
          <p className="text-xs text-white/40">No reflections saved yet</p>
        ) : (
          <ul className="space-y-2">
            {reflections.slice(0, 14).map((log) => (
              <li
                key={log.date}
                className="rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3"
              >
                <p className="text-[11px] text-white/40">{formatDisplayDate(log.date)}</p>
                <p className="mt-0.5 text-sm text-[#F5F5F5]">{log.reflection}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
        </>
      )}

      <WeeklyReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        snapshot={reviewSnapshot}
      />
    </div>
  );
}
