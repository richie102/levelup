import { motion } from 'framer-motion';
import { Check, Snowflake } from 'lucide-react';
import type { DailyQuestSet } from '../../types/models';
import type { EvaluatedQuest } from '../../utils/quests';
import { RollingNumber } from '../ui/RollingNumber';

interface DailyQuestsTileProps {
  questSet: DailyQuestSet;
  evaluated: EvaluatedQuest[];
  onClaimChest: () => void;
}

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

function QuestChestSvg({ opened }: { opened: boolean }) {
  return (
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="chestGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5B74C" />
          <stop offset="100%" stopColor="#3DDC97" />
        </linearGradient>
      </defs>
      <motion.path
        d="M7 15C7 11.5 10 9 18 9C26 9 29 11.5 29 15H7Z"
        stroke="url(#chestGold)"
        strokeWidth="1.6"
        strokeLinejoin="round"
        animate={opened ? { y: -3, rotate: -6 } : { y: 0, rotate: 0 }}
        style={{ transformOrigin: '8px 15px' }}
        transition={SPRING}
      />
      <rect
        x="7"
        y="15"
        width="22"
        height="13"
        rx="3"
        stroke="url(#chestGold)"
        strokeWidth="1.6"
      />
      <circle cx="18" cy="21" r="2" fill="url(#chestGold)" />
    </svg>
  );
}

export function DailyQuestsTile({
  questSet,
  evaluated,
  onClaimChest,
}: DailyQuestsTileProps) {
  const completedCount = evaluated.filter((e) => e.isCompleted).length;
  const allCompleted = evaluated.length === 3 && completedCount === 3;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING, delay: 0.1 }}
      className="widget-tile widget-tile-density col-span-2 space-y-4"
    >
      {/* Header + shared 3-segment completion bar */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">
            Daily Quests
          </h2>
          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
            {completedCount}/3
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {evaluated.map((item) => (
            <div
              key={item.quest.id}
              className="h-1 overflow-hidden rounded-full bg-white/[0.08]"
            >
              <motion.div
                className="h-full rounded-full"
                initial={false}
                animate={{ width: `${Math.round(item.ratio * 100)}%` }}
                transition={SPRING}
                style={{
                  backgroundColor: item.isCompleted ? '#3DDC97' : 'var(--accent-color)',
                  boxShadow: item.isCompleted ? '0 0 8px rgba(61,220,151,0.7)' : 'none',
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 3 slim glass rows */}
      <div className="space-y-2">
        {evaluated.map((item) => {
          const r = 11;
          const circ = 2 * Math.PI * r;
          const ringColor = item.isCompleted
            ? '#3DDC97'
            : item.quest.difficulty === 'hard'
              ? '#9B8CFF'
              : item.quest.difficulty === 'medium'
                ? '#4C8DFF'
                : 'rgba(255,255,255,0.45)';

          return (
            <div
              key={item.quest.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5 transition ${
                item.isCompleted ? 'opacity-75' : 'opacity-100'
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                  <svg width="28" height="28" viewBox="0 0 28 28" className="-rotate-90">
                    <circle
                      cx="14"
                      cy="14"
                      r={r}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="2.2"
                    />
                    <motion.circle
                      cx="14"
                      cy="14"
                      r={r}
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      initial={false}
                      animate={{ strokeDashoffset: circ - item.ratio * circ }}
                      transition={SPRING}
                    />
                  </svg>
                  {item.isCompleted && (
                    <Check
                      size={11}
                      strokeWidth={2.2}
                      className="absolute text-[#3DDC97]"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {item.quest.title}
                  </p>
                  <p className="text-[10px] text-[var(--text-secondary)] capitalize">
                    {item.quest.difficulty} · {item.current}/{item.target}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-baseline gap-0.5 text-xs font-medium text-[#3DDC97]">
                <span>+</span>
                <RollingNumber value={item.quest.xp} className="tabular-nums" />
                <span className="text-[10px] text-white/40">XP</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bonus Chest Reward when all 3 quests are completed */}
      {allCompleted && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#3DDC97]/25 bg-[#3DDC97]/[0.06] px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <QuestChestSvg opened={Boolean(questSet.chestClaimed)} />
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                {questSet.chestClaimed ? 'Quest chest opened' : 'All quests complete'}
              </p>
              <p className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                {questSet.chestClaimed ? (
                  <>
                    <span>+{questSet.chestBonusXp} XP</span>
                    {questSet.chestGotFreeze && (
                      <span className="inline-flex items-center gap-1 text-[#4C8DFF]">
                        · <Snowflake size={11} strokeWidth={1.5} /> +1 Freeze
                      </span>
                    )}
                  </>
                ) : (
                  <span>Bonus XP + chance for a freeze</span>
                )}
              </p>
            </div>
          </div>

          {!questSet.chestClaimed && (
            <button
              type="button"
              onClick={onClaimChest}
              className="primary-pill-btn shrink-0 px-4 py-2 text-xs transition active:scale-95"
            >
              Open
            </button>
          )}
        </motion.div>
      )}
    </motion.section>
  );
}
