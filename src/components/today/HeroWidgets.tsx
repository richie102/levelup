import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw, Snowflake } from 'lucide-react';
import { RollingNumber } from '../ui/RollingNumber';

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

function usePulseActive(lastPulse: { categoryId: string; ts: number } | null, matchId: string) {
  const [pulsing, setPulsing] = useState(false);
  useEffect(() => {
    if (!lastPulse || lastPulse.categoryId !== matchId) return;
    setPulsing(true);
    const t = window.setTimeout(() => setPulsing(false), 550);
    return () => window.clearTimeout(t);
  }, [lastPulse, matchId]);
  return pulsing;
}

/* 1. LEVEL TILE: Big level number + thin glowing XP line with bright head */
export function LevelHeroTile({
  level,
  currentXp,
  nextXp,
  progressPct,
  todayXp,
  index,
}: {
  level: number;
  currentXp: number;
  nextXp: number;
  progressPct: number;
  todayXp: number;
  index: number;
}) {
  const pct = Math.max(4, Math.min(100, progressPct));

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileTap={{ scale: 0.97 }}
      transition={{ ...SPRING, delay: index * 0.04 }}
      className="widget-tile widget-tile-density flex min-h-[168px] flex-col justify-between"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-white/50">Level</span>
        <span className="text-xs text-[#3DDC97]">+{todayXp} XP</span>
      </div>

      <div className="my-2 flex items-baseline gap-1.5">
        <RollingNumber value={level} className="hero-num text-[56px]" />
        <span className="hero-unit text-lg">xp {currentXp}/{nextXp}</span>
      </div>

      {/* Thin glowing XP line with bright head */}
      <div className="relative h-4 flex items-center">
        <div className="h-[2px] w-full rounded-full bg-white/[0.08]" />
        <motion.div
          className="absolute left-0 h-[2px] rounded-full"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={SPRING}
          style={{
            background: 'linear-gradient(90deg, rgba(76,141,255,0.25) 0%, var(--accent-color) 100%)',
            boxShadow: '0 0 12px var(--accent-color)',
          }}
        />
        <motion.span
          className="absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#F5F5F5]"
          initial={false}
          animate={{ left: `${pct}%` }}
          transition={SPRING}
          style={{
            boxShadow: '0 0 10px 2px rgba(76,141,255,0.95)',
          }}
        />
      </div>
    </motion.section>
  );
}

/* 2. STREAK TILE: Giant day count + blurred glowing SVG flame + freeze pips + week row */
export function StreakHeroTile({
  streak,
  weekDots,
  atRisk,
  freezesLeft,
  totalWeeklyFreezes = 2,
  onOpenFreeze,
  index,
}: {
  streak: number;
  weekDots: {
    date: string;
    label: string;
    qualified: boolean;
    frozen: boolean;
    restDay: boolean;
    isToday: boolean;
  }[];
  atRisk: boolean;
  freezesLeft: number;
  totalWeeklyFreezes?: number;
  onOpenFreeze: () => void;
  index: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileTap={{ scale: 0.97 }}
      transition={{ ...SPRING, delay: index * 0.04 }}
      onClick={onOpenFreeze}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenFreeze();
        }
      }}
      aria-label={`Streak ${streak} ${streak === 1 ? 'day' : 'days'}, ${freezesLeft} ${freezesLeft === 1 ? 'freeze' : 'freezes'} remaining. Tap to manage freeze.`}
      className="widget-tile widget-tile-density flex min-h-[168px] cursor-pointer flex-col justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-medium text-white/50">Streak</span>
          {/* Freeze pips */}
          <div className="mt-1.5 flex items-center gap-1" title={`${freezesLeft} freezes left`}>
            <Snowflake size={10} strokeWidth={1.5} className="text-[#4C8DFF]/80" />
            {Array.from({ length: Math.max(2, totalWeeklyFreezes) }, (_, i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 rounded-full transition-colors"
                style={{
                  backgroundColor:
                    i < freezesLeft ? '#4C8DFF' : 'rgba(255,255,255,0.14)',
                  boxShadow:
                    i < freezesLeft ? '0 0 6px rgba(76,141,255,0.75)' : 'none',
                }}
              />
            ))}
          </div>
        </div>

        {/* Blurred glowing SVG flame (no emoji) */}
        <motion.div
          animate={{ scale: [1, 1.07, 1], opacity: [0.82, 1, 0.82] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="relative -mt-1 -mr-1 h-11 w-11"
          aria-hidden="true"
        >
          <svg viewBox="0 0 48 48" className="h-full w-full overflow-visible">
            <defs>
              <radialGradient id="flameGlow" cx="50%" cy="62%" r="50%">
                <motion.stop
                  offset="0%"
                  animate={{ stopOpacity: [0.75, 1, 0.8] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  stopColor={atRisk ? '#FF5A4F' : '#FFB86B'}
                />
                <stop offset="55%" stopColor="#FF5A4F" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FF5A4F" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="flameCore" x1="0" y1="0" x2="0" y2="1">
                <motion.stop
                  offset="0%"
                  animate={{ stopColor: ['#FFF0D4', '#FFD28A', '#FFF0D4'] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.stop
                  offset="52%"
                  animate={{ stopColor: ['#FF8A5B', '#FF6A45', '#FF8A5B'] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                />
                <stop offset="100%" stopColor="#FF5A4F" />
              </linearGradient>
              <filter id="flameBlur" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.5" />
              </filter>
            </defs>
            <circle cx="24" cy="27" r="17" fill="url(#flameGlow)" filter="url(#flameBlur)" />
            <motion.path
              d="M25.5 7C25.5 7 34 15.8 34 25.5C34 31.8 29.5 37 24 37C18.5 37 14 31.8 14 25.5C14 20.6 17.1 16.5 19.6 13.8C19.6 13.8 19.2 18.2 21.8 19.5C20.5 14.3 25.5 7 25.5 7Z"
              fill="url(#flameCore)"
              animate={{ scaleY: [1, 1.05, 0.98, 1], scaleX: [1, 0.97, 1.03, 1] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '24px 37px' }}
              opacity="0.94"
            />
          </svg>
        </motion.div>
      </div>

      <div className="flex items-baseline gap-1.5">
        <RollingNumber value={streak} className="hero-num text-[56px]" />
        <span className="hero-unit text-xl">{streak === 1 ? 'day' : 'days'}</span>
      </div>

      {/* Faint week row (with rest day & frozen states) */}
      <div className="flex items-center justify-between pt-1">
        {weekDots.map((d) => (
          <div key={d.date} className="flex flex-col items-center gap-1">
            <span
              className="h-1.5 w-1.5 rounded-full transition-colors"
              style={{
                backgroundColor: d.frozen
                  ? '#4C8DFF'
                  : d.qualified
                    ? '#3DDC97'
                    : d.isToday && atRisk
                      ? '#FF5A4F'
                      : d.restDay
                        ? 'transparent'
                        : 'rgba(255,255,255,0.14)',
                border: d.restDay && !d.qualified ? '1px solid rgba(255,255,255,0.28)' : 'none',
                boxShadow: d.frozen
                  ? '0 0 6px rgba(76,141,255,0.8)'
                  : d.qualified
                    ? '0 0 6px rgba(61,220,151,0.7)'
                    : 'none',
              }}
            />
            <span className="text-[9px] text-white/30">{d.label}</span>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

/* 3. FITNESS TILE: Two glowing wavy lines (green today, red yesterday) + marker dot */
export function FitnessHeroTile({
  value,
  unit,
  completionPct,
  lastPulse,
  index,
}: {
  value: number;
  unit: string;
  completionPct: number;
  lastPulse: { categoryId: string; ts: number } | null;
  index: number;
}) {
  const pulsing = usePulseActive(lastPulse, 'cat-fitness');

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, scale: pulsing ? [1, 1.03, 1] : 1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ ...SPRING, delay: index * 0.04 }}
      className="widget-tile flex min-h-[184px] flex-col justify-between p-5"
    >
      {/* Flowing dual sine waves */}
      <div className="relative -mx-5 -mt-1 h-16 overflow-hidden">
        <svg viewBox="0 0 220 64" className="h-full w-full overflow-visible" preserveAspectRatio="none">
          <defs>
            <filter id="waveGlow" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Yesterday red wave */}
          <motion.path
            d="M -60 36 Q -30 22, 0 36 T 60 36 T 120 36 T 180 36 T 240 36 T 300 36"
            fill="none"
            stroke="#FF5A4F"
            strokeWidth="2"
            strokeOpacity="0.82"
            filter="url(#waveGlow)"
            animate={{ x: [0, -60] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
          />

          {/* Today green wave */}
          <motion.path
            d="M -60 28 Q -30 44, 0 28 T 60 28 T 120 28 T 180 28 T 240 28 T 300 28"
            fill="none"
            stroke="#3DDC97"
            strokeWidth="2.4"
            filter="url(#waveGlow)"
            animate={{ x: [0, 60] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
          />

          {/* Current value marker dot */}
          <circle
            cx={40 + Math.round((completionPct / 100) * 140)}
            cy="32"
            r="4.5"
            fill="#F5F5F5"
            stroke="#3DDC97"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div>
        <div className="flex items-baseline gap-1.5">
          <RollingNumber value={value} className="hero-num text-[50px]" />
          <span className="hero-unit text-base">{unit}</span>
        </div>

        <div className="mt-2 flex items-center gap-2.5 text-[11px] text-white/45">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5A4F]" />
            yesterday
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3DDC97]" />
            today
          </span>
        </div>
      </div>
    </motion.section>
  );
}

/* 4. SLEEP TILE: Orbit arc with soft violet moon glow that fills as sleep target is reached */
export function SleepHeroTile({
  hoursLabel,
  progressRatio,
  lastPulse,
  index,
}: {
  hoursLabel: string;
  progressRatio: number;
  lastPulse: { categoryId: string; ts: number } | null;
  index: number;
}) {
  const pulsing = usePulseActive(lastPulse, 'cat-sleep');
  const clamped = Math.max(0, Math.min(1, progressRatio));
  const arcLength = 128;
  const dashOffset = arcLength - clamped * arcLength;
  const moonCx = 16 + clamped * 108;
  const moonCy = 44 - Math.sin(clamped * Math.PI) * 26;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, scale: pulsing ? [1, 1.03, 1] : 1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ ...SPRING, delay: index * 0.04 }}
      className="widget-tile flex min-h-[184px] flex-col justify-between p-5"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-white/50">Sleep</span>
        <span className="text-[11px] text-[#9B8CFF]">
          {Math.round(progressRatio * 100)}%
        </span>
      </div>

      {/* Orbit arc + soft violet moon glow */}
      <div className="relative my-1 flex h-14 items-center justify-center">
        <svg viewBox="0 0 140 56" className="h-full w-full overflow-visible">
          <defs>
            <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#9B8CFF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#9B8CFF" stopOpacity="0" />
            </radialGradient>
            <filter id="sleepBlur" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>

          <path
            d="M 16 44 Q 70 2 124 44"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <motion.path
            d="M 16 44 Q 70 2 124 44"
            fill="none"
            stroke="#9B8CFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            initial={false}
            animate={{ strokeDashoffset: dashOffset }}
            transition={SPRING}
          />
          <motion.circle
            cx={moonCx}
            cy={moonCy}
            r="11"
            fill="url(#moonGlow)"
            filter="url(#sleepBlur)"
            animate={{ opacity: clamped > 0 ? [0.55, 0.95, 0.55] : 0.2 }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.circle
            cx={moonCx}
            cy={moonCy}
            r="4.5"
            fill={clamped > 0 ? '#F5F5F5' : 'rgba(255,255,255,0.4)'}
          />
        </svg>
      </div>

      <div className="flex items-baseline gap-1.5">
        <RollingNumber value={hoursLabel} className="hero-num text-[52px]" />
        <span className="hero-unit text-lg">hrs</span>
      </div>
    </motion.section>
  );
}

/* 5. NUTRITION TILE: Layered soft gradient rings + water/nutrition readout */
export function NutritionHeroTile({
  value,
  unit,
  ratio,
  lastPulse,
  index,
}: {
  value: number;
  unit: string;
  ratio: number;
  lastPulse: { categoryId: string; ts: number } | null;
  index: number;
}) {
  const pulsing = usePulseActive(lastPulse, 'cat-nutrition');
  const outerCirc = 2 * Math.PI * 24;
  const innerCirc = 2 * Math.PI * 17;
  const clamped = Math.max(0, Math.min(1, ratio));

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, scale: pulsing ? [1, 1.03, 1] : 1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ ...SPRING, delay: index * 0.04 }}
      className="widget-tile widget-tile-density flex min-h-[168px] flex-col justify-between"
    >
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium text-white/50">Nutrition</span>

        <motion.svg
          viewBox="0 0 60 60"
          className="h-14 w-14 -rotate-90"
          animate={{ opacity: [0.88, 1, 0.88] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <defs>
            <linearGradient id="nutriRing1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3DDC97" />
              <stop offset="100%" stopColor="#4C8DFF" />
            </linearGradient>
            <linearGradient id="nutriRing2" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#9B8CFF" />
              <stop offset="100%" stopColor="#3DDC97" />
            </linearGradient>
          </defs>

          <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
          <motion.circle
            cx="30"
            cy="30"
            r="24"
            fill="none"
            stroke="url(#nutriRing1)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={outerCirc}
            initial={false}
            animate={{ strokeDashoffset: outerCirc - clamped * outerCirc }}
            transition={SPRING}
          />
          <circle cx="30" cy="30" r="17" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="3.5" />
          <motion.circle
            cx="30"
            cy="30"
            r="17"
            fill="none"
            stroke="url(#nutriRing2)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={innerCirc}
            initial={false}
            animate={{ strokeDashoffset: innerCirc - Math.min(1, clamped * 1.15) * innerCirc }}
            transition={SPRING}
          />
        </motion.svg>
      </div>

      <div className="flex items-baseline gap-1.5">
        <RollingNumber value={value} className="hero-num text-[46px]" />
        <span className="hero-unit text-base">{unit}</span>
      </div>
    </motion.section>
  );
}

/* 6. STUDIES TILE: Circular glowing focus timer ring + live countdown, tap to start/pause */
export function StudiesHeroTile({
  lastPulse,
  index,
}: {
  lastPulse: { categoryId: string; ts: number } | null;
  index: number;
}) {
  const pulsing = usePulseActive(lastPulse, 'cat-studies');
  const DEFAULT_SECONDS = 25 * 60;
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_SECONDS);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = 1 - secondsLeft / DEFAULT_SECONDS;
  const circ = 2 * Math.PI * 24;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, scale: pulsing ? [1, 1.03, 1] : 1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ ...SPRING, delay: index * 0.04 }}
      className="widget-tile widget-tile-density flex min-h-[168px] flex-col justify-between"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-white/50">Focus</span>
        <div className="flex items-center gap-1.5">
          {secondsLeft < DEFAULT_SECONDS && (
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(DEFAULT_SECONDS);
              }}
              aria-label="Reset focus timer"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 text-white/50 hover:text-white"
            >
              <RotateCcw size={12} strokeWidth={1.5} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/80 hover:text-white"
          >
            {running ? <Pause size={12} strokeWidth={1.5} /> : <Play size={12} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setRunning((r) => !r)}
        className="flex items-center gap-2.5 text-left focus:outline-none"
      >
        <div className="relative h-12 w-12 shrink-0">
          <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90 overflow-visible">
            <defs>
              <filter id="timerGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.5" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.5" />
            <motion.circle
              cx="30"
              cy="30"
              r="24"
              fill="none"
              stroke="#4C8DFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circ}
              filter="url(#timerGlow)"
              initial={false}
              animate={{ strokeDashoffset: circ - Math.max(0.04, progress) * circ }}
              transition={SPRING}
            />
          </svg>
        </div>

        <div className="min-w-0">
          <p className="hero-num text-[28px]">{mins}:{secs}</p>
          <p className="mt-1 text-[11px] text-white/40">
            {running ? 'focusing' : 'tap to start'}
          </p>
        </div>
      </button>
    </motion.section>
  );
}
