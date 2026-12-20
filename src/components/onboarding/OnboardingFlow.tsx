import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useLevelup } from '../../store/LevelupContext';
import type { AccentKey, Task } from '../../types/models';
import { CategoryIcon } from '../ui/CategoryIcon';

export interface GoalPreset {
  id: string;
  name: string;
  iconKey: string;
  accent: AccentKey;
  starterTasks: Omit<Task, 'id' | 'categoryId' | 'order' | 'createdAt'>[];
}

export const GOAL_PRESETS: GoalPreset[] = [
  {
    id: 'cat-fitness',
    name: 'Fitness',
    iconKey: 'pulse',
    accent: 'emerald',
    starterTasks: [
      { name: '30m Movement / Workout', xp: 20, schedule: { type: 'daily' } },
      { name: 'Daily Steps', xp: 15, schedule: { type: 'daily' }, target: { goal: 8000, unit: 'steps', step: 2000 } },
    ],
  },
  {
    id: 'cat-sleep',
    name: 'Sleep',
    iconKey: 'moon',
    accent: 'indigo',
    starterTasks: [
      { name: 'Lights Out Before 11 PM', xp: 15, schedule: { type: 'daily' } },
      { name: 'No Screens 30m Before Bed', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-nutrition',
    name: 'Nutrition',
    iconKey: 'droplet',
    accent: 'teal',
    starterTasks: [
      { name: 'Hydration', xp: 10, schedule: { type: 'daily' }, target: { goal: 2000, unit: 'ml', step: 250 } },
      { name: 'Whole Food Meals', xp: 15, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-studies',
    name: 'Studies',
    iconKey: 'layers',
    accent: 'sky',
    starterTasks: [
      { name: 'Deep Study Session', xp: 25, schedule: { type: 'daily' }, target: { goal: 45, unit: 'min', step: 15 } },
      { name: 'Review Flashcards', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-reading',
    name: 'Reading',
    iconKey: 'layers',
    accent: 'violet',
    starterTasks: [
      { name: 'Read 20 Pages', xp: 15, schedule: { type: 'daily' } },
      { name: 'Capture 1 Highlight', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-mindfulness',
    name: 'Mindfulness',
    iconKey: 'heart',
    accent: 'rose',
    starterTasks: [
      { name: '10m Breathwork', xp: 15, schedule: { type: 'daily' }, target: { goal: 10, unit: 'min', step: 5 } },
      { name: 'Evening Gratitude', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-creative',
    name: 'Creative',
    iconKey: 'palette',
    accent: 'amber',
    starterTasks: [
      { name: '30m Creative Practice', xp: 20, schedule: { type: 'daily' }, target: { goal: 30, unit: 'min', step: 15 } },
      { name: 'Sketch or Draft Idea', xp: 10, schedule: { type: 'daily' } },
    ],
  },
];

const ACCENT_SWATCHES = [
  { hex: '#4C8DFF', hue: 217, label: 'Blue' },
  { hex: '#3DDC97', hue: 154, label: 'Green' },
  { hex: '#9B8CFF', hue: 248, label: 'Violet' },
  { hex: '#FF5A4F', hue: 4, label: 'Coral' },
  { hex: '#F5B74C', hue: 38, label: 'Amber' },
  { hex: '#2DD4BF', hue: 172, label: 'Teal' },
  { hex: '#E879F9', hue: 292, label: 'Orchid' },
  { hex: '#38BDF8', hue: 199, label: 'Cyan' },
];

const TARGET_OPTIONS = [
  { label: 'Easy', pct: 50, desc: 'Flexible pace — complete half your tasks to keep streaks' },
  { label: 'Normal', pct: 70, desc: 'Balanced daily target for steady momentum' },
  { label: 'Hard', pct: 90, desc: 'High accountability — near-clean sweep required' },
];

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

interface OnboardingFlowProps {
  mode: 'first-launch' | 'replay';
  onFinish: () => void;
}

export function OnboardingFlow({ mode, onFinish }: OnboardingFlowProps) {
  const { state, updateTheme, completeOnboarding } = useLevelup();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [selectedGoalNames, setSelectedGoalNames] = useState<string[]>([
    'Fitness',
    'Sleep',
    'Nutrition',
    'Studies',
  ]);
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customGoals, setCustomGoals] = useState<string[]>([]);
  const [dailyTarget, setDailyTarget] = useState<number>(
    state.settings.streakThreshold || 70
  );

  const theme = state.settings.theme;

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(3, next));
    setDir(clamped >= step ? 1 : -1);
    setStep(clamped);
  };

  const toggleGoal = (name: string) => {
    setSelectedGoalNames((prev) =>
      prev.includes(name) ? prev.filter((g) => g !== name) : [...prev, name]
    );
  };

  const handleAddCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    if (!customGoals.includes(trimmed)) {
      setCustomGoals((prev) => [...prev, trimmed]);
    }
    if (!selectedGoalNames.includes(trimmed)) {
      setSelectedGoalNames((prev) => [...prev, trimmed]);
    }
    setCustomName('');
    setCustomOpen(false);
  };

  const handleComplete = (skipped = false) => {
    const chosen = skipped
      ? ['Fitness', 'Sleep', 'Nutrition', 'Studies']
      : selectedGoalNames.length > 0
        ? selectedGoalNames
        : ['Fitness', 'Sleep'];

    completeOnboarding({
      goalNames: chosen,
      streakThreshold: dailyTarget,
      isReplay: mode === 'replay',
    });
    onFinish();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome onboarding"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-black/55 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] backdrop-blur-2xl"
    >
      {/* Top Bar: Dot Indicator & Skip */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Step ${i + 1}`}
              className="h-2 rounded-full transition-all"
              style={{
                width: i === step ? 22 : 8,
                backgroundColor:
                  i === step ? 'var(--accent-color)' : 'rgba(255,255,255,0.2)',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => handleComplete(true)}
          className="text-xs font-medium text-white/55 hover:text-white"
        >
          Skip
        </button>
      </div>

      {/* Swipeable Center Card */}
      <div className="mx-auto flex w-full max-w-md flex-1 items-center overflow-hidden py-4">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ opacity: 0, x: dir > 0 ? 44 : -44 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir > 0 ? -44 : 44 }}
            transition={SPRING}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.22}
            onDragEnd={(_, info) => {
              if (info.offset.x < -55) goTo(step + 1);
              else if (info.offset.x > 55) goTo(step - 1);
            }}
            className="widget-tile w-full p-7"
          >
            {step === 0 && (
              <div className="space-y-6 py-4">
                <div
                  className="h-12 w-12 rounded-2xl border border-white/15"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, var(--accent-color), transparent 80%)`,
                    boxShadow: '0 0 28px rgba(76,141,255,0.35)',
                  }}
                />
                <div className="space-y-2.5">
                  <h1 className="hero-num text-5xl">Levelup</h1>
                  <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                    Turn daily habits into calm, measurable momentum with XP, streaks, and weekly insight.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => goTo(1)}
                  className="primary-pill-btn w-full py-3.5 transition active:scale-[0.97]"
                >
                  Continue
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                    Pick your focus
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Each goal seeds starter habits you can customize anytime.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {GOAL_PRESETS.map((goal) => {
                    const active = selectedGoalNames.includes(goal.name);
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => toggleGoal(goal.name)}
                        aria-pressed={active}
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition active:scale-95 ${
                          active
                            ? 'primary-pill-btn border-transparent'
                            : 'border-white/12 bg-white/[0.03] text-[var(--text-secondary)]'
                        }`}
                      >
                        <CategoryIcon iconKey={goal.iconKey} size={14} />
                        <span>{goal.name}</span>
                      </button>
                    );
                  })}

                  {customGoals.map((cg) => {
                    const active = selectedGoalNames.includes(cg);
                    return (
                      <button
                        key={cg}
                        type="button"
                        onClick={() => toggleGoal(cg)}
                        aria-pressed={active}
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition active:scale-95 ${
                          active
                            ? 'primary-pill-btn border-transparent'
                            : 'border-white/12 bg-white/[0.03] text-[var(--text-secondary)]'
                        }`}
                      >
                        <CategoryIcon iconKey="target" size={14} />
                        <span>{cg}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setCustomOpen((o) => !o)}
                    className="flex items-center gap-1.5 rounded-full border border-dashed border-white/20 px-3.5 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Plus size={13} strokeWidth={1.5} />
                    <span>Custom</span>
                  </button>
                </div>

                {customOpen && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustom();
                        }
                      }}
                      placeholder="Custom goal name..."
                      autoFocus
                      className="flex-1 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustom}
                      className="primary-pill-btn px-4 py-2 text-xs"
                    >
                      Add
                    </button>
                  </div>
                )}

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(0)}
                    className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo(2)}
                    className="primary-pill-btn flex-1 py-3"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                    Pick an accent
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Updates your interface live — fine-tune anytime in Profile.
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-3 py-2">
                  {ACCENT_SWATCHES.map((sw) => {
                    const active =
                      theme.accentHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() =>
                          updateTheme({ accentHex: sw.hex, accentHue: sw.hue })
                        }
                        aria-label={sw.label}
                        aria-pressed={active}
                        className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition active:scale-95 ${
                          active
                            ? 'border-white/40 bg-white/10'
                            : 'border-white/[0.06] bg-white/[0.02]'
                        }`}
                      >
                        <span
                          className="h-6 w-6 rounded-full"
                          style={{
                            backgroundColor: sw.hex,
                            boxShadow: active ? `0 0 14px ${sw.hex}` : 'none',
                          }}
                        />
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          {sw.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => goTo(1)}
                    className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo(3)}
                    className="primary-pill-btn flex-1 py-3"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                    Daily target
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Percentage of scheduled tasks needed each day to keep your streak.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {TARGET_OPTIONS.map((opt) => {
                    const active = dailyTarget === opt.pct;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setDailyTarget(opt.pct)}
                        aria-pressed={active}
                        className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition active:scale-[0.98] ${
                          active
                            ? 'border-white/35 bg-white/10'
                            : 'border-white/[0.07] bg-white/[0.025]'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                            {opt.desc}
                          </p>
                        </div>
                        <span
                          className="ml-3 shrink-0 text-lg font-light tabular-nums"
                          style={{
                            color: active ? 'var(--accent-color)' : 'var(--text-secondary)',
                          }}
                        >
                          {opt.pct}%
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => goTo(2)}
                    className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleComplete(false)}
                    className="primary-pill-btn flex-1 py-3"
                  >
                    {mode === 'replay' ? 'Add goals' : 'Start tracking'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="text-center text-[11px] text-white/35">
        Swipe or tap to navigate · Step {step + 1} of 4
      </p>
    </div>
  );
}
