import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Sliders } from 'lucide-react';
import type { TodayCategoryGroup } from '../../hooks/useDerivedStats';
import type { Task } from '../../types/models';
import { CATEGORY_ACCENT_HEX } from '../../utils/categoryDefaults';
import { CategoryIcon } from '../ui/CategoryIcon';
import { RollingNumber } from '../ui/RollingNumber';
import { SwipeableTaskRow } from './SwipeableTaskRow';

interface CategoryExpandedViewProps {
  group: TodayCategoryGroup;
  allCategoryTasks: Task[];
  onClose: () => void;
  onToggleTask: (taskId: string) => void;
  onAdjustTask: (taskId: string, delta: number) => void;
  onAddTask: () => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onCustomize: () => void;
}

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

export function CategoryExpandedView({
  group,
  allCategoryTasks,
  onClose,
  onToggleTask,
  onAdjustTask,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onCustomize,
}: CategoryExpandedViewProps) {
  const { category, stats, tasks, completedCount } = group;
  const totalCount = tasks.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const color = CATEGORY_ACCENT_HEX[category.accent] ?? '#4C8DFF';
  const [showAllTasks, setShowAllTasks] = useState(false);

  const todayIds = new Set(tasks.map((t) => t.task.id));
  const otherTasks = allCategoryTasks.filter((t) => !todayIds.has(t.id));

  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 px-3 pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:items-center"
    >
      <motion.div
        layoutId={`cat-tile-${category.id}`}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.35 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 90 || info.velocity.y > 420) {
            onClose();
          }
        }}
        onClick={(e) => e.stopPropagation()}
        transition={SPRING}
        className="widget-tile flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden p-6"
      >
        {/* Drag handle */}
        <div className="mx-auto mb-4 h-1 w-10 shrink-0 rounded-full bg-white/15" />

        {/* Big Progress Header */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Today"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/75 hover:text-white"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <CategoryIcon iconKey={category.emoji} size={18} className="shrink-0 text-white/85" />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-medium text-[#F5F5F5]">
                {category.name}
              </h2>
              <p className="text-xs text-white/45">
                Lv.{stats.levelProgress.level} · {stats.streak}d streak · {completedCount}/{totalCount} done
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCustomize}
            aria-label="Customize category"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/65 hover:text-white"
          >
            <Sliders size={15} strokeWidth={1.5} />
          </button>
        </div>

        {/* Progress Ring & Big Percentage */}
        <div className="mb-5 flex items-center justify-between rounded-[24px] border border-white/[0.06] bg-white/[0.025] px-5 py-4">
          <div className="flex items-baseline gap-1.5">
            <RollingNumber value={pct} className="hero-num text-[52px]" />
            <span className="hero-unit text-lg">%</span>
          </div>

          <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
            <circle cx="32" cy="32" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4.5" />
            <motion.circle
              cx="32"
              cy="32"
              r={ringRadius}
              fill="none"
              stroke={color}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              initial={false}
              animate={{ strokeDashoffset: ringCirc - (pct / 100) * ringCirc }}
              transition={SPRING}
              style={{ filter: `drop-shadow(0 0 8px ${color}88)` }}
            />
          </svg>
        </div>

        {/* Scrollable Task List */}
        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5 pb-4">
          {tasks.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 py-6 text-center text-xs text-white/40">
              No tasks scheduled today
            </p>
          ) : (
            tasks.map((item) => (
              <SwipeableTaskRow
                key={item.task.id}
                item={item}
                accentHex={color}
                onToggle={onToggleTask}
                onAdjust={onAdjustTask}
                onEdit={() => onEditTask(item.task)}
                onDelete={() => onDeleteTask(item.task.id)}
              />
            ))
          )}

          {otherTasks.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowAllTasks((s) => !s)}
                className="text-xs text-white/40 hover:text-white/70"
              >
                {showAllTasks
                  ? 'Hide other days'
                  : `Show ${otherTasks.length} other-day task${otherTasks.length > 1 ? 's' : ''}`}
              </button>
              {showAllTasks && (
                <div className="mt-2 space-y-2 opacity-65">
                  {otherTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between rounded-2xl border border-white/[0.05] px-4 py-2.5 text-xs text-white/65"
                    >
                      <span>{task.name}</span>
                      <span>+{task.xp} XP</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Add Task White Pill */}
        <div className="pt-3">
          <button
            type="button"
            onClick={onAddTask}
            className="primary-pill-btn flex w-full items-center justify-center gap-1.5 py-3.5 transition active:scale-[0.97]"
          >
            <Plus size={15} strokeWidth={2} />
            <span>Add task</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
