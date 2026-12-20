import { motion } from 'framer-motion';
import { Check, ListChecks, Minus, Plus } from 'lucide-react';
import type { TodayCategoryGroup } from '../../hooks/useDerivedStats';
import { CategoryIcon } from '../ui/CategoryIcon';

interface ChecklistTileProps {
  groups: TodayCategoryGroup[];
  completedCount: number;
  totalCount: number;
  onToggleTask: (taskId: string) => void;
  onAdjustTask: (taskId: string, delta: number) => void;
  onOpenNewTask: () => void;
  onOpenCategories: () => void;
}

export function ChecklistTile({
  groups,
  completedCount,
  totalCount,
  onToggleTask,
  onAdjustTask,
  onOpenNewTask,
  onOpenCategories,
}: ChecklistTileProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28, delay: 0.24 }}
      className="widget-tile col-span-2 p-6"
    >
      {/* Header matching Reminder widget in reference */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ListChecks size={18} strokeWidth={1.5} className="text-white/75" />
          <h2 className="text-base font-medium tracking-tight text-[#F5F5F5]">
            Today
          </h2>
        </div>
        <span className="text-sm font-normal text-white/45 tabular-nums">
          {completedCount}/{totalCount}
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm text-white/50">No tasks scheduled today</p>
          <div className="mt-4 flex justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenNewTask}
              className="primary-pill-btn px-5 py-2.5 transition active:scale-95"
            >
              Add task
            </button>
            <button
              type="button"
              onClick={onOpenCategories}
              className="rounded-full border border-white/10 px-4 py-2.5 text-sm text-white/70"
            >
              Categories
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.category.id} className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/40">
                <CategoryIcon iconKey={group.category.emoji} size={12} />
                <span>{group.category.name}</span>
              </div>

              <div className="space-y-2">
                {group.tasks.map((item) => {
                  const { task, completionValue, isCompleted } = item;
                  return (
                    <motion.div
                      key={task.id}
                      layout
                      whileTap={{ scale: 0.985 }}
                      className="flex items-center justify-between gap-3 py-1"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-pressed={isCompleted}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none"
                      >
                        <motion.span
                          animate={{
                            scale: isCompleted ? [1, 1.15, 1] : 1,
                            backgroundColor: isCompleted
                              ? 'rgba(255, 255, 255, 0.24)'
                              : 'rgba(255, 255, 255, 0.08)',
                          }}
                          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                        >
                          {isCompleted && (
                            <Check size={13} strokeWidth={2} className="text-[#F5F5F5]" />
                          )}
                        </motion.span>

                        <div className="min-w-0 flex-1">
                          <span
                            className={`block truncate text-[15px] transition-opacity ${
                              isCompleted
                                ? 'text-white/35 line-through decoration-white/35'
                                : 'text-[#F5F5F5]'
                            }`}
                          >
                            {task.name}
                          </span>
                          {task.target && (
                            <span className="text-xs text-white/40 tabular-nums">
                              {completionValue} / {task.target.goal} {task.target.unit}
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {task.target ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onAdjustTask(task.id, -task.target!.step)}
                              disabled={completionValue <= 0}
                              aria-label={`Decrease ${task.name}`}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:text-white disabled:opacity-30"
                            >
                              <Minus size={12} strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustTask(task.id, task.target!.step)}
                              aria-label={`Increase ${task.name}`}
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/85 transition active:scale-90"
                            >
                              <Plus size={12} strokeWidth={1.5} />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs text-white/35">+{task.xp}</span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenNewTask}
              className="primary-pill-btn w-full py-3 transition active:scale-[0.97]"
            >
              Add task
            </button>
          </div>
        </div>
      )}
    </motion.section>
  );
}
