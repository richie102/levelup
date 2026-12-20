import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Check, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import type { TodayTaskView } from '../../types/models';

interface SwipeableTaskRowProps {
  item: TodayTaskView;
  accentHex: string;
  onToggle: (taskId: string) => void;
  onAdjust: (taskId: string, delta: number) => void;
  onEdit: () => void;
  onDelete: () => void;
}

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

export function SwipeableTaskRow({
  item,
  accentHex,
  onToggle,
  onAdjust,
  onEdit,
  onDelete,
}: SwipeableTaskRowProps) {
  const { task, completionValue, isCompleted } = item;
  const x = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 300, damping: 28 });
  const fillOpacity = useTransform(springX, [0, 84], [0, 0.28]);
  const fillWidth = useTransform(springX, [0, 110], ['0%', '100%']);
  const actionsOpacity = useTransform(springX, [-90, -24, 0], [1, 0.4, 0]);
  const [pulseRing, setPulseRing] = useState(false);
  const prevDone = useRef(isCompleted);

  useEffect(() => {
    if (!prevDone.current && isCompleted) {
      setPulseRing(true);
      const t = window.setTimeout(() => setPulseRing(false), 550);
      prevDone.current = isCompleted;
      return () => window.clearTimeout(t);
    }
    prevDone.current = isCompleted;
  }, [isCompleted]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02]">
      {/* Swipe-left Edit/Delete revealed behind row */}
      <motion.div
        style={{ opacity: actionsOpacity }}
        className="absolute inset-y-0 right-2 flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${task.name}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white/80 hover:text-white"
        >
          <Pencil size={13} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${task.name}`}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#FF5A4F]/40 bg-[#FF5A4F]/20 text-[#FF5A4F]"
        >
          <Trash2 size={13} strokeWidth={1.5} />
        </button>
      </motion.div>

      {/* Swipe-right category color fill */}
      <motion.div
        style={{
          width: fillWidth,
          opacity: fillOpacity,
          backgroundColor: accentHex,
        }}
        className="pointer-events-none absolute inset-y-0 left-0"
      />

      {/* Draggable foreground row */}
      <motion.div
        layout
        layoutId={`task-row-${task.id}`}
        drag="x"
        dragConstraints={{ left: -96, right: 96 }}
        dragElastic={0.18}
        style={{ x: springX }}
        onDragEnd={(_, info) => {
          if (info.offset.x > 64) {
            onToggle(task.id);
            x.set(0);
          } else if (info.offset.x < -56) {
            x.set(-88);
          } else {
            x.set(0);
          }
        }}
        transition={SPRING}
        className="relative z-10 flex items-center justify-between gap-3 bg-[#171719]/90 px-4 py-3"
      >
        <button
          type="button"
          onClick={() => {
            if (x.get() < -20) {
              x.set(0);
              return;
            }
            onToggle(task.id);
          }}
          aria-pressed={isCompleted}
          className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none"
        >
          {/* Animated draw-on checkbox with radial pulse */}
          <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
            {pulseRing && (
              <motion.span
                initial={{ scale: 0.7, opacity: 0.75 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{ border: `1.5px solid ${accentHex}` }}
              />
            )}
            <motion.span
              animate={{
                scale: isCompleted ? [1, 1.15, 1] : 1,
                backgroundColor: isCompleted ? `${accentHex}33` : 'rgba(255,255,255,0.06)',
                borderColor: isCompleted ? accentHex : 'rgba(255,255,255,0.18)',
              }}
              transition={SPRING}
              className="flex h-6 w-6 items-center justify-center rounded-full border"
            >
              {isCompleted ? (
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                  <motion.path
                    d="M3.5 8.5L6.5 11.5L12.5 4.5"
                    stroke="#F5F5F5"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.24, ease: 'easeOut' }}
                  />
                </svg>
              ) : (
                <Check size={12} strokeWidth={1.5} className="opacity-0" />
              )}
            </motion.span>
          </span>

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
            <span className="text-[11px] text-white/40 tabular-nums">
              {task.target
                ? `${completionValue} / ${task.target.goal} ${task.target.unit} · +${task.xp} XP`
                : `+${task.xp} XP`}
            </span>
          </div>
        </button>

        {task.target && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAdjust(task.id, -task.target!.step)}
              disabled={completionValue <= 0}
              aria-label={`Decrease ${task.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-white disabled:opacity-30"
            >
              <Minus size={12} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => onAdjust(task.id, task.target!.step)}
              aria-label={`Increase ${task.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/90 active:scale-90"
            >
              <Plus size={12} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
