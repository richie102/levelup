import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useDerivedStats } from '../../hooks/useDerivedStats';
import { useLevelup } from '../../store/LevelupContext';
import { formatDisplayDate } from '../../utils/date';
import type { SuggestedAdjustment, WeeklyReviewSnapshot } from '../../utils/weeklyReview';
import { RollingNumber } from '../ui/RollingNumber';

interface WeeklyReviewModalProps {
  open: boolean;
  onClose: () => void;
  snapshot: WeeklyReviewSnapshot;
}

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

function buildCurve(values: number[], w: number, h: number): string {
  if (values.length === 0) return '';
  const pts = values.map((v, i) => ({
    x: values.length <= 1 ? w / 2 : (i / (values.length - 1)) * w,
    y: h - 10 - (Math.max(0, Math.min(100, v)) / 100) * (h - 20),
  }));
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const cx = (pts[i].x + pts[i + 1].x) / 2;
    d += ` C ${cx.toFixed(1)} ${pts[i].y.toFixed(1)}, ${cx.toFixed(1)} ${pts[i + 1].y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

export function WeeklyReviewModal({
  open,
  onClose,
  snapshot,
}: WeeklyReviewModalProps) {
  const { state, updateTask, addTask, saveWeeklyReview } = useLevelup();
  const { profile } = useDerivedStats();

  const existingReview = state.reviews[snapshot.weekKey];
  const [cardIdx, setCardIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [proudNote, setProudNote] = useState(existingReview?.proudNote ?? '');
  const [applied, setApplied] = useState(Boolean(existingReview?.suggestionApplied));
  const [saved, setSaved] = useState(false);

  if (!open) return null;

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(4, next));
    if (clamped === cardIdx) return;
    setDirection(clamped > cardIdx ? 1 : -1);
    setCardIdx(clamped);
  };

  const handleApplySuggestion = (s: SuggestedAdjustment) => {
    if (applied) return;
    if (s.type === 'lower_target' && s.taskId && s.newGoal) {
      const targetTask = state.tasks.find((t) => t.id === s.taskId);
      if (targetTask?.target) {
        updateTask(s.taskId, {
          target: { ...targetTask.target, goal: s.newGoal },
        });
      }
    } else if (s.type === 'shift_time' && s.taskId && s.newTime) {
      updateTask(s.taskId, { reminderTime: s.newTime });
    } else if (s.type === 'add_starter') {
      addTask({
        categoryId: s.categoryId,
        name: '10m Starter Habit',
        xp: 10,
        schedule: { type: 'daily' },
        target: { goal: 10, unit: 'min', step: 5 },
      });
    }
    setApplied(true);
  };

  const handleSave = () => {
    saveWeeklyReview({
      weekKey: snapshot.weekKey,
      weekScorePct: snapshot.weekScorePct,
      deltaVsLastWeek: snapshot.deltaVsLastWeek,
      xpEarned: snapshot.xpEarned,
      bestDay: snapshot.bestDay,
      worstDay: snapshot.worstDay,
      strongestCategoryId: snapshot.strongestCategory?.category.id ?? null,
      weakestCategoryId: snapshot.weakestCategory?.category.id ?? null,
      proudNote: proudNote.trim(),
      suggestionApplied: applied,
      savedAt: new Date().toISOString(),
    });
    setSaved(true);
    window.setTimeout(() => onClose(), 400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Weekly Review"
      className="fixed inset-0 z-50 flex flex-col bg-[#070708]/95 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-xl"
    >
      {/* Top Bar + 5 Story Progress Dots */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 py-2">
        <div className="flex flex-1 gap-1.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Review card ${i + 1}`}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"
            >
              <span
                className="block h-full rounded-full transition-all"
                style={{
                  width: i <= cardIdx ? '100%' : '0%',
                  backgroundColor: i === cardIdx ? 'var(--accent-color)' : '#F5F5F5',
                }}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close weekly review"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 hover:text-white"
        >
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Swipeable Vertical Story Viewport */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center overflow-hidden py-3">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={cardIdx}
            custom={direction}
            initial={{ opacity: 0, y: direction > 0 ? 48 : -48 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction > 0 ? -48 : 48 }}
            transition={SPRING}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.y < -50 || info.velocity.y < -350) goTo(cardIdx + 1);
              else if (info.offset.y > 50 || info.velocity.y > 350) goTo(cardIdx - 1);
            }}
            className="widget-tile flex min-h-[410px] flex-col justify-between p-7"
          >
            {cardIdx === 0 && (
              <>
                <span className="text-xs text-white/45">
                  Week of {formatDisplayDate(snapshot.weekKey)}
                </span>
                <div>
                  <p className="text-sm text-white/55">Week Score</p>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <RollingNumber value={snapshot.weekScorePct} className="hero-num text-[72px]" />
                    <span className="hero-unit text-2xl">%</span>
                  </div>
                  <p
                    className="mt-3 text-sm font-medium"
                    style={{
                      color: snapshot.deltaVsLastWeek >= 0 ? '#3DDC97' : '#FF5A4F',
                    }}
                  >
                    {snapshot.deltaVsLastWeek >= 0 ? '+' : ''}
                    {snapshot.deltaVsLastWeek}% vs last week
                  </p>
                </div>
                <p className="text-xs text-white/45">
                  {snapshot.questsCompleted} daily quest{snapshot.questsCompleted === 1 ? '' : 's'} cleared this week
                </p>
              </>
            )}

            {cardIdx === 1 && (
              <>
                <span className="text-xs text-white/45">Progression</span>
                <div>
                  <p className="text-sm text-white/55">XP Earned This Week</p>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <RollingNumber value={snapshot.xpEarned} className="hero-num text-[68px]" />
                    <span className="hero-unit text-xl">xp</span>
                  </div>
                  <div className="mt-6 space-y-2">
                    <div className="flex justify-between text-xs text-white/55">
                      <span>Level {profile.level}</span>
                      <span>
                        {profile.currentLevelXp} / {profile.nextLevelXp} XP
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#4C8DFF]"
                        style={{
                          width: `${profile.progressPct}%`,
                          boxShadow: '0 0 10px rgba(76,141,255,0.8)',
                        }}
                      />
                    </div>
                  </div>
                </div>
                <p className="text-xs text-white/45">
                  Swipe up to see your daily highs and lows
                </p>
              </>
            )}

            {cardIdx === 2 && (
              <>
                <span className="text-xs text-white/45">Daily Rhythm</span>
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
                      <p className="text-[11px] text-[#3DDC97]">Best Day</p>
                      <p className="hero-num mt-1 text-3xl">
                        {snapshot.bestDay ? `${snapshot.bestDay.ratePct}%` : '—'}
                      </p>
                      <p className="mt-1 text-[11px] text-white/45">
                        {snapshot.bestDay ? formatDisplayDate(snapshot.bestDay.date) : 'No data'}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
                      <p className="text-[11px] text-[#FF5A4F]">Lowest Day</p>
                      <p className="hero-num mt-1 text-3xl">
                        {snapshot.worstDay ? `${snapshot.worstDay.ratePct}%` : '—'}
                      </p>
                      <p className="mt-1 text-[11px] text-white/45">
                        {snapshot.worstDay ? formatDisplayDate(snapshot.worstDay.date) : 'No data'}
                      </p>
                    </div>
                  </div>

                  {/* Mini bar-of-dots chart */}
                  <div className="flex items-end justify-between gap-2 pt-2">
                    {snapshot.dayBreakdown.map((d) => {
                      const dots = d.ratePct === 0 ? 0 : Math.max(1, Math.round((d.ratePct / 100) * 6));
                      return (
                        <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
                          <div className="flex flex-col-reverse gap-1">
                            {[0, 1, 2, 3, 4, 5].map((row) => (
                              <span
                                key={row}
                                className="h-2 w-2 rounded-full"
                                style={{
                                  backgroundColor:
                                    row < dots ? '#3DDC97' : 'rgba(255,255,255,0.08)',
                                }}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-white/40">{d.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <span className="text-xs text-white/40">Mon — Sun completion dots</span>
              </>
            )}

            {cardIdx === 3 && (
              <>
                <span className="text-xs text-white/45">Category Balance</span>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5">
                      <p className="text-[11px] text-[#3DDC97]">Strongest</p>
                      <p className="mt-1 truncate text-sm font-medium text-[#F5F5F5]">
                        {snapshot.strongestCategory?.category.name ?? '—'}
                      </p>
                      <p className="text-xs text-white/50">
                        {snapshot.strongestCategory?.pct ?? 0}%
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5">
                      <p className="text-[11px] text-[#FF5A4F]">Weakest</p>
                      <p className="mt-1 truncate text-sm font-medium text-[#F5F5F5]">
                        {snapshot.weakestCategory?.category.name ?? '—'}
                      </p>
                      <p className="text-xs text-white/50">
                        {snapshot.weakestCategory?.pct ?? 0}%
                      </p>
                    </div>
                  </div>

                  {/* Glowing line chart over the week */}
                  <div className="h-24 w-full">
                    <svg viewBox="0 0 280 88" className="h-full w-full overflow-visible">
                      <path
                        d={buildCurve(snapshot.weakestCategory?.dailyPcts ?? [0, 0, 0, 0, 0, 0, 0], 280, 88)}
                        fill="none"
                        stroke="#FF5A4F"
                        strokeWidth="2"
                        strokeOpacity="0.8"
                      />
                      <path
                        d={buildCurve(snapshot.strongestCategory?.dailyPcts ?? [0, 0, 0, 0, 0, 0, 0], 280, 88)}
                        fill="none"
                        stroke="#3DDC97"
                        strokeWidth="2.4"
                        style={{ filter: 'drop-shadow(0 0 8px rgba(61,220,151,0.75))' }}
                      />
                    </svg>
                  </div>
                </div>
                <span className="text-xs text-white/40">7-day category trend</span>
              </>
            )}

            {cardIdx === 4 && (
              <>
                <span className="text-xs text-white/45">Focus Next Week</span>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-white/55">Priority Category</p>
                    <h2 className="mt-1 text-3xl font-light tracking-tight text-[#F5F5F5]">
                      {snapshot.weakestCategory?.category.name ?? 'All Balanced'}
                    </h2>
                  </div>

                  {snapshot.suggestion && (
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 space-y-3">
                      <p className="text-xs text-white/75">{snapshot.suggestion.label}</p>
                      <button
                        type="button"
                        disabled={applied}
                        onClick={() => handleApplySuggestion(snapshot.suggestion!)}
                        className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                          applied
                            ? 'border border-[#3DDC97]/40 bg-[#3DDC97]/15 text-[#3DDC97]'
                            : 'primary-pill-btn active:scale-95'
                        }`}
                      >
                        {applied ? 'Adjustment applied' : 'Apply adjustment'}
                      </button>
                    </div>
                  )}

                  <div>
                    <label htmlFor="proud-note" className="mb-1.5 block text-xs text-white/50">
                      One thing I&apos;m proud of this week
                    </label>
                    <input
                      id="proud-note"
                      type="text"
                      maxLength={140}
                      value={proudNote}
                      onChange={(e) => setProudNote(e.target.value)}
                      placeholder="Write a quick win..."
                      className="w-full border-b border-white/15 bg-transparent pb-2 text-sm text-[#F5F5F5] placeholder:text-white/25 focus:border-white/40 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  className="primary-pill-btn w-full py-3.5 transition active:scale-[0.97]"
                >
                  {saved ? 'Review saved' : 'Save review'}
                </button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom vertical card controls */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between px-2">
        <button
          type="button"
          onClick={() => goTo(cardIdx - 1)}
          disabled={cardIdx === 0}
          className="flex h-10 items-center gap-1 rounded-full border border-white/10 px-4 text-xs text-white/70 disabled:opacity-25"
        >
          <ChevronUp size={15} strokeWidth={1.5} />
          <span>Prev</span>
        </button>

        <span className="text-xs text-white/40 tabular-nums">
          {cardIdx + 1} / 5
        </span>

        <button
          type="button"
          onClick={() => goTo(cardIdx + 1)}
          disabled={cardIdx === 4}
          className="flex h-10 items-center gap-1 rounded-full border border-white/10 px-4 text-xs text-white/70 disabled:opacity-25"
        >
          <span>Next</span>
          <ChevronDown size={15} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
