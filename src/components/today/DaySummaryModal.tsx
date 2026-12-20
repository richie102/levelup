import { useEffect, useState } from 'react';
import type { DailySummaryData } from '../../types/models';
import { formatDisplayDate } from '../../utils/date';
import { Modal } from '../ui/Modal';

interface DaySummaryModalProps {
  open: boolean;
  onClose: () => void;
  summary: DailySummaryData;
  streakThreshold: number;
  onSaveReflection: (dateKey: string, text: string) => void;
}

export function DaySummaryModal({
  open,
  onClose,
  summary,
  streakThreshold,
  onSaveReflection,
}: DaySummaryModalProps) {
  const [reflection, setReflection] = useState(summary.reflection);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setReflection(summary.reflection);
      setSavedNotice(false);
    }
  }, [open, summary.reflection]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveReflection(summary.date, reflection);
    setSavedNotice(true);
    window.setTimeout(() => onClose(), 400);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="End of Day"
      subtitle={formatDisplayDate(summary.date)}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-[24px] border border-white/[0.06] bg-white/[0.03] p-3.5 text-center">
            <p className="text-[11px] text-white/45">Done</p>
            <p className="hero-num mt-1 text-3xl">{summary.completionRate}%</p>
          </div>
          <div className="rounded-[24px] border border-white/[0.06] bg-white/[0.03] p-3.5 text-center">
            <p className="text-[11px] text-white/45">XP</p>
            <p className="hero-num mt-1 text-3xl text-[#3DDC97]">+{summary.xpEarned}</p>
          </div>
          <div className="rounded-[24px] border border-white/[0.06] bg-white/[0.03] p-3.5 text-center">
            <p className="text-[11px] text-white/45">Streak</p>
            <p className="hero-num mt-1 text-3xl">{summary.overallStreak}d</p>
          </div>
        </div>

        <p className="rounded-full border border-white/[0.06] bg-white/[0.02] px-4 py-2 text-center text-xs text-white/50">
          {summary.streakQualified
            ? `Streak target (${streakThreshold}%) reached`
            : `Reach ${streakThreshold}% to keep your streak`}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[24px] border border-white/[0.06] bg-white/[0.03] p-3.5">
            <p className="mb-2 text-xs font-medium text-[#3DDC97]">
              Done ({summary.completedTasks.length})
            </p>
            {summary.completedTasks.length === 0 ? (
              <p className="text-xs text-white/35">None yet</p>
            ) : (
              <ul className="space-y-1 text-xs text-white/75">
                {summary.completedTasks.map((t) => (
                  <li key={t.id} className="truncate">
                    {t.name}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-[24px] border border-white/[0.06] bg-white/[0.03] p-3.5">
            <p className="mb-2 text-xs font-medium text-white/45">
              Missed ({summary.missedTasks.length})
            </p>
            {summary.missedTasks.length === 0 ? (
              <p className="text-xs text-white/35">All complete</p>
            ) : (
              <ul className="space-y-1 text-xs text-white/50">
                {summary.missedTasks.map((t) => (
                  <li key={t.id} className="truncate">
                    {t.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="daily-reflection" className="mb-1.5 block text-xs text-white/50">
              One-line reflection
            </label>
            <input
              id="daily-reflection"
              type="text"
              maxLength={140}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Write a note for today..."
              autoFocus
              className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-[#F5F5F5] placeholder:text-white/30 focus:border-white/25 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="primary-pill-btn w-full py-3.5 transition active:scale-[0.97]"
          >
            {savedNotice ? 'Saved' : 'Save reflection'}
          </button>
        </form>
      </div>
    </Modal>
  );
}
