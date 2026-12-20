import { useEffect, useState } from 'react';
import type { RepeatSchedule, Task, TaskTarget, Weekday } from '../../types/models';
import { WEEKDAY_LABELS } from '../../utils/date';
import { Modal } from '../ui/Modal';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  categoryId: string;
  categoryName?: string;
  initial?: Task | null;
  onSave: (data: {
    categoryId: string;
    name: string;
    xp: number;
    schedule: RepeatSchedule;
    target?: TaskTarget;
    reminderTime?: string;
  }) => void;
}

const XP_PRESETS = [5, 10, 15, 25, 50];

export function TaskModal({
  open,
  onClose,
  categoryId,
  categoryName,
  initial,
  onSave,
}: TaskModalProps) {
  const [name, setName] = useState('');
  const [xp, setXp] = useState(10);
  const [scheduleType, setScheduleType] = useState<'daily' | 'weekdays'>('daily');
  const [days, setDays] = useState<Weekday[]>([1, 2, 3, 4, 5]);
  const [hasTarget, setHasTarget] = useState(false);
  const [goal, setGoal] = useState(30);
  const [unit, setUnit] = useState('min');
  const [step, setStep] = useState(10);
  const [reminderTime, setReminderTime] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setXp(initial?.xp ?? 10);
    setReminderTime(initial?.reminderTime ?? '');
    if (initial?.schedule.type === 'weekdays') {
      setScheduleType('weekdays');
      setDays(initial.schedule.days);
    } else {
      setScheduleType('daily');
      setDays([1, 2, 3, 4, 5]);
    }
    if (initial?.target) {
      setHasTarget(true);
      setGoal(initial.target.goal);
      setUnit(initial.target.unit);
      setStep(initial.target.step);
    } else {
      setHasTarget(false);
      setGoal(30);
      setUnit('min');
      setStep(10);
    }
  }, [open, initial]);

  const toggleDay = (day: Weekday) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const schedule: RepeatSchedule =
      scheduleType === 'daily'
        ? { type: 'daily' }
        : { type: 'weekdays', days: days.length > 0 ? days : [1, 2, 3, 4, 5] };

    const target: TaskTarget | undefined = hasTarget
      ? {
          goal: Math.max(1, Number(goal) || 1),
          unit: unit.trim() || 'units',
          step: Math.max(1, Number(step) || 1),
        }
      : undefined;

    onSave({
      categoryId: initial?.categoryId ?? categoryId,
      name: name.trim(),
      xp: Math.max(1, Number(xp) || 10),
      schedule,
      target,
      reminderTime: reminderTime || undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Task' : 'New Task'}
      subtitle={categoryName}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="task-name" className="mb-1.5 block text-xs text-white/50">
            Task name
          </label>
          <input
            id="task-name"
            type="text"
            required
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Drink 2000 ml water"
            autoFocus
            className="w-full border-b border-white/15 bg-transparent pb-2 text-xl font-light text-[#F5F5F5] placeholder:text-white/25 focus:border-white/40 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="task-xp" className="mb-1.5 block text-xs text-white/50">
            XP reward
          </label>
          <div className="flex items-center gap-2">
            <div className="flex flex-1 gap-1.5">
              {XP_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setXp(preset)}
                  className={`flex-1 rounded-full border py-2 text-xs transition ${
                    xp === preset
                      ? 'border-white/35 bg-white/15 text-[#F5F5F5]'
                      : 'border-white/[0.08] text-white/50'
                  }`}
                >
                  +{preset}
                </button>
              ))}
            </div>
            <input
              id="task-xp"
              type="number"
              min={1}
              max={500}
              value={xp}
              onChange={(e) => setXp(Number(e.target.value))}
              className="w-16 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-2 text-center text-xs text-[#F5F5F5] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs text-white/50">Repeat</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setScheduleType('daily')}
              className={`rounded-full border py-2 text-xs transition ${
                scheduleType === 'daily'
                  ? 'border-white/35 bg-white/15 text-[#F5F5F5]'
                  : 'border-white/[0.08] text-white/50'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => setScheduleType('weekdays')}
              className={`rounded-full border py-2 text-xs transition ${
                scheduleType === 'weekdays'
                  ? 'border-white/35 bg-white/15 text-[#F5F5F5]'
                  : 'border-white/[0.08] text-white/50'
              }`}
            >
              Weekdays
            </button>
          </div>

          {scheduleType === 'weekdays' && (
            <div className="mt-2.5 flex justify-between gap-1.5">
              {WEEKDAY_LABELS.map((item) => {
                const active = days.includes(item.day);
                return (
                  <button
                    key={item.day}
                    type="button"
                    onClick={() => toggleDay(item.day)}
                    aria-pressed={active}
                    aria-label={item.label}
                    className={`flex h-9 flex-1 items-center justify-center rounded-full border text-xs transition ${
                      active
                        ? 'border-white/35 bg-white/15 text-[#F5F5F5]'
                        : 'border-white/[0.08] text-white/45'
                    }`}
                  >
                    {item.short}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-[24px] border border-white/[0.06] bg-white/[0.025] p-3.5">
          <label className="flex cursor-pointer items-center justify-between">
            <div>
              <span className="block text-xs font-medium text-[#F5F5F5]">Numeric target</span>
              <span className="text-[11px] text-white/45">Quick +/- logging</span>
            </div>
            <input
              type="checkbox"
              checked={hasTarget}
              onChange={(e) => setHasTarget(e.target.checked)}
              className="h-4 w-4 accent-[#4C8DFF]"
            />
          </label>

          {hasTarget && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="target-goal" className="mb-1 block text-[11px] text-white/45">
                  Goal
                </label>
                <input
                  id="target-goal"
                  type="number"
                  min={1}
                  value={goal}
                  onChange={(e) => setGoal(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-[#F5F5F5] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="target-unit" className="mb-1 block text-[11px] text-white/45">
                  Unit
                </label>
                <input
                  id="target-unit"
                  type="text"
                  maxLength={12}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="ml"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-[#F5F5F5] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="target-step" className="mb-1 block text-[11px] text-white/45">
                  Step
                </label>
                <input
                  id="target-step"
                  type="number"
                  min={1}
                  value={step}
                  onChange={(e) => setStep(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-[#F5F5F5] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="primary-pill-btn w-full py-3.5 transition active:scale-[0.97]"
        >
          {initial ? 'Save task' : 'Add task'}
        </button>
      </form>
    </Modal>
  );
}
