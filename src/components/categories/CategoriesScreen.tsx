import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDerivedStats } from '../../hooks/useDerivedStats';
import { useLevelup } from '../../store/LevelupContext';
import type { Category, Task } from '../../types/models';
import { describeSchedule } from '../../utils/date';
import { NewTaskSheet } from '../today/NewTaskSheet';
import { CategoryIcon } from '../ui/CategoryIcon';
import { CategoryModal } from './CategoryModal';
import { TaskModal } from './TaskModal';

const DATA_LINE_COLORS = ['#3DDC97', '#9B8CFF', '#4C8DFF', '#FF5A4F', '#3DDC97'];

export function CategoriesScreen() {
  const {
    state,
    addCategory,
    updateCategory,
    deleteCategory,
    moveCategory,
    addTask,
    updateTask,
    deleteTask,
  } = useLevelup();
  const { sortedCategories, categoryStatsMap } = useDerivedStats();

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [newSheetCatId, setNewSheetCatId] = useState<string | null>(null);
  const [editingTaskModal, setEditingTaskModal] = useState<{
    open: boolean;
    categoryId: string;
    categoryName: string;
    task: Task | null;
  }>({ open: false, categoryId: '', categoryName: '', task: null });
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  return (
    <div className="space-y-3.5">
      <header className="flex items-center justify-between px-1 pb-0.5">
        <div>
          <p className="text-xs text-white/45">{sortedCategories.length} categories</p>
          <h1 className="text-2xl font-medium tracking-tight text-[#F5F5F5]">
            Categories
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCategory(null);
            setCatModalOpen(true);
          }}
          className="primary-pill-btn flex h-9 items-center gap-1.5 px-4 transition active:scale-95"
        >
          <Plus size={14} strokeWidth={2} />
          <span>Category</span>
        </button>
      </header>

      <div className="space-y-3">
        {sortedCategories.map((cat, idx) => {
          const stats = categoryStatsMap.get(cat.id);
          const catTasks = state.tasks
            .filter((t) => t.categoryId === cat.id && !t.archivedAt)
            .sort((a, b) => a.order - b.order);
          const lineColor = DATA_LINE_COLORS[idx % DATA_LINE_COLORS.length];
          const pct = Math.max(4, stats?.levelProgress.progressPct ?? 0);

          return (
            <motion.section
              key={cat.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28, delay: idx * 0.04 }}
              className="widget-tile space-y-4 p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <CategoryIcon iconKey={cat.emoji} size={18} className="text-white/80" />
                    <h2 className="truncate text-lg font-medium tracking-tight text-[#F5F5F5]">
                      {cat.name}
                    </h2>
                    {stats && (
                      <span className="text-xs text-white/40">
                        Lv.{stats.levelProgress.level} · {stats.streak}d
                      </span>
                    )}
                  </div>

                  {/* Glowing thin XP line */}
                  <div className="relative flex h-2 items-center max-w-[200px]">
                    <div className="h-[2px] w-full rounded-full bg-white/[0.08]" />
                    <div
                      className="absolute left-0 h-[2px] rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: lineColor,
                        boxShadow: `0 0 10px ${lineColor}aa`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveCategory(cat.id, 'up')}
                    disabled={idx === 0}
                    aria-label={`Move ${cat.name} up`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-white/55 transition hover:text-white disabled:opacity-25"
                  >
                    <ArrowUp size={13} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCategory(cat.id, 'down')}
                    disabled={idx === sortedCategories.length - 1}
                    aria-label={`Move ${cat.name} down`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-white/55 transition hover:text-white disabled:opacity-25"
                  >
                    <ArrowDown size={13} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(cat);
                      setCatModalOpen(true);
                    }}
                    aria-label={`Edit ${cat.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-white/55 transition hover:text-white"
                  >
                    <Pencil size={13} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDeleteCatId((prev) => (prev === cat.id ? null : cat.id))
                    }
                    aria-label={`Delete ${cat.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] text-white/45 transition hover:border-[#FF5A4F]/40 hover:text-[#FF5A4F]"
                  >
                    <Trash2 size={13} strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              {confirmDeleteCatId === cat.id && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FF5A4F]/35 bg-[#FF5A4F]/10 px-3.5 py-2.5 text-xs">
                  <span className="text-white/85">Delete {cat.name} and its tasks?</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCatId(null)}
                      className="rounded-full border border-white/15 px-3 py-1 text-white/75"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteCategory(cat.id);
                        setConfirmDeleteCatId(null);
                      }}
                      className="rounded-full bg-[#FF5A4F] px-3 py-1 font-medium text-white"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {catTasks.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-white/10 py-3 text-center text-xs text-white/35">
                    No tasks yet
                  </p>
                ) : (
                  catTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-[#F5F5F5]">{task.name}</p>
                        <p className="mt-0.5 text-[11px] text-white/40">
                          +{task.xp} XP · {describeSchedule(task)}
                          {task.target ? ` · ${task.target.goal} ${task.target.unit}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingTaskModal({
                              open: true,
                              categoryId: cat.id,
                              categoryName: cat.name,
                              task,
                            })
                          }
                          aria-label={`Edit ${task.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-white/45 hover:text-white"
                        >
                          <Pencil size={13} strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(task.id)}
                          aria-label={`Delete ${task.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-white/45 hover:text-[#FF5A4F]"
                        >
                          <Trash2 size={13} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  ))
                )}

                <button
                  type="button"
                  onClick={() => setNewSheetCatId(cat.id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] py-2.5 text-xs font-medium text-white/75 transition hover:text-white active:scale-[0.98]"
                >
                  <Plus size={14} strokeWidth={1.5} />
                  <span>Add task</span>
                </button>
              </div>
            </motion.section>
          );
        })}
      </div>

      <CategoryModal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        initial={editingCategory}
        onSave={(data) => {
          if (editingCategory) {
            updateCategory(editingCategory.id, data);
          } else {
            addCategory(data);
          }
        }}
      />

      <TaskModal
        open={editingTaskModal.open}
        onClose={() => setEditingTaskModal((s) => ({ ...s, open: false }))}
        categoryId={editingTaskModal.categoryId}
        categoryName={editingTaskModal.categoryName}
        initial={editingTaskModal.task}
        onSave={(data) => {
          if (editingTaskModal.task) {
            updateTask(editingTaskModal.task.id, data);
          }
        }}
      />

      <NewTaskSheet
        open={Boolean(newSheetCatId)}
        onClose={() => setNewSheetCatId(null)}
        categories={sortedCategories}
        initialCategoryId={newSheetCatId ?? undefined}
        onCreateTask={addTask}
      />
    </div>
  );
}
