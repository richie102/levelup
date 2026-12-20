import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, CircleDot, ListFilter, X } from 'lucide-react';
import type { TaskInput } from '../../store/LevelupContext';
import type { Category, RepeatSchedule, Weekday } from '../../types/models';
import { WEEKDAY_LABELS } from '../../utils/date';
import { CategoryIcon } from '../ui/CategoryIcon';
import { RollingNumber } from '../ui/RollingNumber';

interface NewTaskSheetProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  initialCategoryId?: string;
  onCreateTask: (input: TaskInput) => void;
}

const MINUTE_OPTIONS = Array.from({ length: 36 }, (_, i) => (i + 1) * 5); // 5 .. 180
const ITEM_HEIGHT = 54;

function CircularDurationDial({
  minutes,
  onChange,
}: {
  minutes: number;
  onChange: (mins: number) => void;
}) {
  const dialRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const svg = dialRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let angle = Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI) + 90;
    if (angle < 0) angle += 360;
    const rawMins = Math.round((angle / 360) * 180);
    const snapped = Math.max(5, Math.min(180, Math.round(rawMins / 5) * 5));
    onChange(snapped);
  };

  const ratio = minutes / 180;
  const radius = 74;
  const circ = 2 * Math.PI * radius;
  const angleRad = ((ratio * 360 - 90) * Math.PI) / 180;
  const knobX = 96 + radius * Math.cos(angleRad);
  const knobY = 96 + radius * Math.sin(angleRad);

  return (
    <div className="flex flex-col items-center py-2">
      <svg
        ref={dialRef}
        width="192"
        height="192"
        viewBox="0 0 192 192"
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setDragging(false)}
        className="touch-none cursor-pointer select-none overflow-visible"
        role="slider"
        aria-label="Duration minutes dial"
        aria-valuemin={5}
        aria-valuemax={180}
        aria-valuenow={minutes}
      >
        <defs>
          <filter id="dialGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle
          cx="96"
          cy="96"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="8"
        />

        <circle
          cx="96"
          cy="96"
          r={radius}
          fill="none"
          stroke="#4C8DFF"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ - ratio * circ}
          transform="rotate(-90 96 96)"
          filter="url(#dialGlow)"
        />

        <circle
          cx={knobX}
          cy={knobY}
          r="9"
          fill="#F5F5F5"
          style={{ filter: 'drop-shadow(0 0 8px rgba(76,141,255,0.9))' }}
        />

        <foreignObject x="32" y="56" width="128" height="80">
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex items-baseline gap-1">
              <RollingNumber value={minutes} className="hero-num text-[44px]" />
              <span className="hero-unit text-sm">min</span>
            </div>
          </div>
        </foreignObject>
      </svg>
    </div>
  );
}

export function NewTaskSheet({
  open,
  onClose,
  categories,
  initialCategoryId,
  onCreateTask,
}: NewTaskSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(
    initialCategoryId ?? categories[0]?.id ?? 'cat-fitness'
  );
  const [minutes, setMinutes] = useState(25);
  const [pickerMode, setPickerMode] = useState<'wheel' | 'dial'>('wheel');
  const [selectedDays, setSelectedDays] = useState<Weekday[]>([1, 2, 3, 4, 5, 6, 0]);
  const [reminderTime, setReminderTime] = useState('09:00');

  const calculatedXp = Math.max(5, Math.round(minutes / 2));
  const selectedCategory =
    categories.find((c) => c.id === categoryId) ?? categories[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setName('');
    setCategoryId(initialCategoryId ?? categories[0]?.id ?? 'cat-fitness');
    setMinutes(25);
    setSelectedDays([1, 2, 3, 4, 5, 6, 0]);
    setReminderTime('09:00');

    // Align scroll wheel to initial 25 min
    window.requestAnimationFrame(() => {
      const idx = MINUTE_OPTIONS.indexOf(25);
      if (wheelRef.current && idx >= 0) {
        wheelRef.current.scrollTop = idx * ITEM_HEIGHT;
      }
    });
  }, [open, initialCategoryId, categories]);

  // Re-sync scroll wheel position when toggling back from Dial -> Wheel
  useEffect(() => {
    if (!open || pickerMode !== 'wheel') return;
    window.requestAnimationFrame(() => {
      const idx = MINUTE_OPTIONS.indexOf(minutes);
      if (wheelRef.current && idx >= 0) {
        wheelRef.current.scrollTop = idx * ITEM_HEIGHT;
      }
    });
  }, [open, pickerMode]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleWheelScroll = () => {
    const el = wheelRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(MINUTE_OPTIONS.length - 1, idx));
    const val = MINUTE_OPTIONS[clamped];
    if (val !== minutes) {
      setMinutes(val);
    }
  };

  const selectWheelMinutes = (val: number) => {
    setMinutes(val);
    const idx = MINUTE_OPTIONS.indexOf(val);
    if (wheelRef.current && idx >= 0) {
      wheelRef.current.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const toggleDay = (day: Weekday) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const schedule: RepeatSchedule =
      selectedDays.length === 7 || selectedDays.length === 0
        ? { type: 'daily' }
        : { type: 'weekdays', days: selectedDays };

    onCreateTask({
      categoryId,
      name: name.trim(),
      xp: calculatedXp,
      schedule,
      target: { goal: minutes, unit: 'min', step: 15 },
      reminderTime: reminderTime || undefined,
    });
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      style={{ maxWidth: '28rem', width: '100%' }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto rounded-t-[36px] p-0 outline-none"
    >
      {open && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="widget-sheet max-h-[90dvh] overflow-y-auto rounded-t-[36px] px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {/* Sheet handle */}
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />

          <div className="mb-4 flex items-center justify-between">
            <h1 id={titleId} className="text-sm font-medium text-white/60">
              New Task
            </h1>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/55 hover:text-white"
            >
              <X size={15} strokeWidth={1.5} />
            </button>
          </div>

          {/* Live Preview Tile */}
          <motion.div
            layoutId="new-task-preview-tile"
            className="widget-tile mb-5 flex items-center justify-between rounded-[28px] px-5 py-4"
          >
            <div className="min-w-0 flex-1 pr-3">
              <div className="flex items-center gap-1.5 text-[11px] text-white/45">
                {selectedCategory && (
                  <>
                    <CategoryIcon iconKey={selectedCategory.emoji} size={12} />
                    <span>{selectedCategory.name}</span>
                  </>
                )}
              </div>
              <p className="mt-0.5 truncate text-base font-medium text-[#F5F5F5]">
                {name.trim() || 'Untitled task'}
              </p>
              <p className="mt-0.5 text-xs text-white/40">
                {minutes} min · {selectedDays.length === 7 ? 'Daily' : `${selectedDays.length} days`}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <div className="flex items-baseline justify-end gap-1">
                <span className="text-xs text-[#3DDC97]">+</span>
                <RollingNumber
                  value={calculatedXp}
                  className="text-3xl font-light tracking-tight text-[#3DDC97]"
                />
                <span className="text-xs text-white/40">XP</span>
              </div>
            </div>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Step 1: Name & Category chips */}
            <div className="space-y-3">
              <input
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Task name..."
                autoFocus
                className="w-full border-b border-white/10 bg-transparent pb-2.5 text-2xl font-light tracking-tight text-[#F5F5F5] placeholder:text-white/25 focus:border-white/35 focus:outline-none"
              />

              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {categories.map((cat) => {
                  const active = cat.id === categoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs transition active:scale-95 ${
                        active
                          ? 'border-white/35 bg-white/12 text-[#F5F5F5]'
                          : 'border-white/[0.07] bg-white/[0.03] text-white/50'
                      }`}
                    >
                      <CategoryIcon iconKey={cat.emoji} size={13} />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Duration Picker (Vertical Scroll Wheel / Circular Dial Toggle) */}
            <div className="rounded-[28px] border border-white/[0.06] bg-white/[0.025] p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-white/50">Duration</span>
                <button
                  type="button"
                  onClick={() =>
                    setPickerMode((m) => (m === 'wheel' ? 'dial' : 'wheel'))
                  }
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-white/70 transition hover:text-white"
                >
                  {pickerMode === 'wheel' ? (
                    <>
                      <CircleDot size={12} strokeWidth={1.5} />
                      <span>Dial</span>
                    </>
                  ) : (
                    <>
                      <ListFilter size={12} strokeWidth={1.5} />
                      <span>Wheel</span>
                    </>
                  )}
                </button>
              </div>

              {pickerMode === 'wheel' ? (
                <div
                  className="relative overflow-hidden"
                  style={{ height: 172, maxHeight: 172 }}
                >
                  {/* Center focus band + fixed "min" unit beside selected number */}
                  <div className="pointer-events-none absolute inset-x-4 top-1/2 flex h-[54px] -translate-y-1/2 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                    <span className="ml-[88px] text-sm font-normal text-white/45">
                      min
                    </span>
                  </div>

                  <div
                    ref={wheelRef}
                    onScroll={handleWheelScroll}
                    style={{ height: 172, maxHeight: 172 }}
                    className="snap-y snap-mandatory overflow-y-auto"
                  >
                    <div className="py-[59px]">
                      {MINUTE_OPTIONS.map((val, idx) => {
                        const selectedIdx = MINUTE_OPTIONS.indexOf(minutes);
                        const dist = Math.abs(idx - selectedIdx);
                        const selected = dist === 0;
                        const targetOpacity = selected ? 1 : dist === 1 ? 0.32 : 0.1;
                        return (
                          <motion.button
                            key={val}
                            type="button"
                            onClick={() => selectWheelMinutes(val)}
                            animate={{
                              scale: selected ? 1 : dist === 1 ? 0.8 : 0.68,
                              opacity: targetOpacity,
                            }}
                            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                            className="flex h-[54px] w-full snap-center items-center justify-center pr-8 focus:outline-none"
                          >
                            <span
                              className={`tabular-nums tracking-[-0.03em] ${
                                selected
                                  ? 'text-[44px] font-light text-[#F5F5F5]'
                                  : 'text-xl font-light text-white/60'
                              }`}
                            >
                              {val}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <CircularDurationDial minutes={minutes} onChange={setMinutes} />
              )}
            </div>

            {/* Step 3: Repeat Days & Reminder Time */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-1 justify-between gap-1">
                {WEEKDAY_LABELS.map((item) => {
                  const active = selectedDays.includes(item.day);
                  return (
                    <button
                      key={item.day}
                      type="button"
                      onClick={() => toggleDay(item.day)}
                      aria-pressed={active}
                      aria-label={item.label}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs transition active:scale-90 ${
                        active
                          ? 'border-white/35 bg-white/15 text-[#F5F5F5]'
                          : 'border-white/[0.08] bg-white/[0.02] text-white/40'
                      }`}
                    >
                      {item.short}
                    </button>
                  );
                })}
              </div>

              <label className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/75">
                <Bell size={13} strokeWidth={1.5} className="text-white/45" />
                <input
                  type="time"
                  aria-label="Reminder time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="bg-transparent text-xs text-[#F5F5F5] focus:outline-none"
                />
              </label>
            </div>

            {/* Final White Pill CTA */}
            <button
              type="submit"
              className="primary-pill-btn w-full py-3.5 transition active:scale-[0.97]"
            >
              Add task
            </button>
          </form>
        </motion.div>
      )}
    </dialog>
  );
}
