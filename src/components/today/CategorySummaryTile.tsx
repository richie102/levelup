import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import type { TodayCategoryGroup } from '../../hooks/useDerivedStats';
import { CATEGORY_ACCENT_HEX } from '../../utils/categoryDefaults';
import { CategoryIcon } from '../ui/CategoryIcon';

interface CategorySummaryTileProps {
  group: TodayCategoryGroup;
  index: number;
  wiggleMode: boolean;
  justCreated: boolean;
  lastPulse: { categoryId: string; ts: number } | null;
  onExpand: () => void;
  onEnterWiggle: () => void;
  onDelete: () => void;
  onCustomize: () => void;
  onDragStartReorder: (id: string) => void;
  onDragOverReorder: (targetId: string) => void;
  onDragEndReorder: () => void;
}

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

function MiniRing({ pct, color }: { pct: number; color: string }) {
  const r = 10;
  const circ = 2 * Math.PI * r;
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" className="-rotate-90 shrink-0">
      <circle cx="13" cy="13" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" />
      <motion.circle
        cx="13"
        cy="13"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={false}
        animate={{ strokeDashoffset: circ - (Math.max(0, Math.min(100, pct)) / 100) * circ }}
        transition={SPRING}
      />
    </svg>
  );
}

function TileHeroVisual({
  categoryId,
  color,
  ratio,
}: {
  categoryId: string;
  color: string;
  ratio: number;
}) {
  if (categoryId === 'cat-fitness') {
    return (
      <div className="my-2 h-11 overflow-hidden">
        <svg viewBox="0 0 140 44" className="h-full w-full overflow-visible" preserveAspectRatio="none">
          <motion.path
            d="M -40 24 Q -20 14, 0 24 T 40 24 T 80 24 T 120 24 T 160 24 T 200 24"
            fill="none"
            stroke="#FF5A4F"
            strokeWidth="1.6"
            strokeOpacity="0.7"
            animate={{ x: [0, -40] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
          />
          <motion.path
            d="M -40 20 Q -20 32, 0 20 T 40 20 T 80 20 T 120 20 T 160 20 T 200 20"
            fill="none"
            stroke={color}
            strokeWidth="2"
            animate={{ x: [0, 40] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'linear' }}
            style={{ filter: `drop-shadow(0 0 6px ${color}aa)` }}
          />
          <circle cx={20 + Math.round(ratio * 100)} cy="22" r="3.5" fill="#F5F5F5" stroke={color} strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  if (categoryId === 'cat-sleep') {
    const arcLen = 110;
    const moonX = 14 + ratio * 92;
    const moonY = 34 - Math.sin(ratio * Math.PI) * 20;
    return (
      <div className="my-2 h-11">
        <svg viewBox="0 0 120 44" className="h-full w-full overflow-visible">
          <path d="M 14 34 Q 60 2 106 34" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" strokeLinecap="round" />
          <motion.path
            d="M 14 34 Q 60 2 106 34"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            initial={false}
            animate={{ strokeDashoffset: arcLen - ratio * arcLen }}
            transition={SPRING}
          />
          <circle
            cx={moonX}
            cy={moonY}
            r="4"
            fill={ratio > 0 ? '#F5F5F5' : 'rgba(255,255,255,0.35)'}
            style={{ filter: ratio > 0 ? `drop-shadow(0 0 8px ${color})` : 'none' }}
          />
        </svg>
      </div>
    );
  }

  if (categoryId === 'cat-nutrition') {
    const c1 = 2 * Math.PI * 16;
    const c2 = 2 * Math.PI * 11;
    return (
      <div className="my-2 flex h-11 items-center">
        <svg viewBox="0 0 42 42" className="h-10 w-10 -rotate-90">
          <circle cx="21" cy="21" r="16" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
          <motion.circle
            cx="21"
            cy="21"
            r="16"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={c1}
            initial={false}
            animate={{ strokeDashoffset: c1 - ratio * c1 }}
            transition={SPRING}
          />
          <circle cx="21" cy="21" r="11" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2.5" />
          <motion.circle
            cx="21"
            cy="21"
            r="11"
            fill="none"
            stroke="#4C8DFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={c2}
            initial={false}
            animate={{ strokeDashoffset: c2 - Math.min(1, ratio * 1.15) * c2 }}
            transition={SPRING}
          />
        </svg>
      </div>
    );
  }

  // Studies & custom categories: glowing smooth wave / arc
  const lineW = 100;
  return (
    <div className="my-2 flex h-11 items-center">
      <svg viewBox="0 0 120 36" className="h-full w-full overflow-visible">
        <path d="M 6 22 Q 36 8, 62 20 T 114 16" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" strokeLinecap="round" />
        <motion.path
          d="M 6 22 Q 36 8, 62 20 T 114 16"
          fill="none"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray={lineW + 25}
          initial={false}
          animate={{ strokeDashoffset: (lineW + 25) * (1 - Math.max(0.08, ratio)) }}
          transition={SPRING}
          style={{ filter: `drop-shadow(0 0 6px ${color}99)` }}
        />
      </svg>
    </div>
  );
}

export function CategorySummaryTile({
  group,
  index,
  wiggleMode,
  justCreated,
  lastPulse,
  onExpand,
  onEnterWiggle,
  onDelete,
  onCustomize,
  onDragStartReorder,
  onDragOverReorder,
  onDragEndReorder,
}: CategorySummaryTileProps) {
  const { category, stats, tasks, completedCount } = group;
  const totalCount = tasks.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const allDone = totalCount > 0 && completedCount === totalCount;
  const color = CATEGORY_ACCENT_HEX[category.accent] ?? '#4C8DFF';

  const [celebrating, setCelebrating] = useState(false);
  const prevAllDone = useRef(allDone);
  const holdTimer = useRef<number | null>(null);
  const didHold = useRef(false);

  // Parallax tilt on hover
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const springTiltX = useSpring(tiltX, { stiffness: 260, damping: 24 });
  const springTiltY = useSpring(tiltY, { stiffness: 260, damping: 24 });

  useEffect(() => {
    if (!prevAllDone.current && allDone) {
      setCelebrating(true);
      const t = window.setTimeout(() => setCelebrating(false), 1200);
      prevAllDone.current = allDone;
      return () => window.clearTimeout(t);
    }
    prevAllDone.current = allDone;
  }, [allDone]);

  const isPulsing = Boolean(lastPulse && lastPulse.categoryId === category.id);

  const startHold = () => {
    didHold.current = false;
    holdTimer.current = window.setTimeout(() => {
      didHold.current = true;
      onEnterWiggle();
    }, 450);
  };

  const cancelHold = () => {
    if (holdTimer.current) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  return (
    <motion.div
      layout
      layoutId={`cat-tile-${category.id}`}
      data-cat-tile-id={category.id}
      draggable={wiggleMode}
      onDragStart={() => onDragStartReorder(category.id)}
      onDragOver={(e) => {
        if (wiggleMode) {
          e.preventDefault();
          onDragOverReorder(category.id);
        }
      }}
      onDragEnd={onDragEndReorder}
      initial={{ opacity: 0, y: 14 }}
      animate={{
        opacity: 1,
        y: 0,
        rotate: wiggleMode ? [-1.1, 1.1, -1.1] : 0,
        scale: isPulsing ? [1, 1.025, 1] : 1,
      }}
      whileTap={wiggleMode ? undefined : { scale: 0.97 }}
      transition={
        wiggleMode
          ? { rotate: { duration: 0.28, repeat: Infinity, ease: 'easeInOut' } }
          : { ...SPRING, delay: index * 0.04 }
      }
      style={{
        rotateX: springTiltX,
        rotateY: springTiltY,
        transformPerspective: 700,
        boxShadow: allDone
          ? `0 0 28px ${color}24, inset 0 1px 0 rgba(255,255,255,0.08)`
          : undefined,
      }}
      onPointerMove={(e) => {
        if (wiggleMode) return;
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        tiltY.set(px * 5);
        tiltX.set(-py * 5);
      }}
      onPointerLeave={() => {
        tiltX.set(0);
        tiltY.set(0);
        cancelHold();
      }}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onClick={() => {
        if (didHold.current || wiggleMode) return;
        onExpand();
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!wiggleMode) onExpand();
        }
      }}
      className="widget-tile widget-tile-density relative flex min-h-[178px] cursor-pointer flex-col justify-between select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      {/* Border perimeter sweep animation on category completion */}
      {celebrating && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <motion.rect
            x="1"
            y="1"
            width="98"
            height="98"
            rx="20"
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={{ pathLength: 1, opacity: [1, 1, 0] }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          />
        </svg>
      )}

      {/* Delete button in wiggle mode */}
      {wiggleMode && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label={`Delete ${category.name}`}
          className="absolute top-3.5 right-3.5 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-[#FF5A4F]/50 bg-[#FF5A4F]/25 text-[#FF5A4F]"
        >
          <Trash2 size={13} strokeWidth={1.5} />
        </button>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <CategoryIcon iconKey={category.emoji} size={15} className="shrink-0 text-white/75" />
          <span className="truncate text-sm font-medium text-[var(--text-primary)]">
            {category.name}
          </span>
        </div>
        {!wiggleMode && <MiniRing pct={pct} color={color} />}
      </div>

      {/* Hero Visual */}
      <TileHeroVisual
        categoryId={category.id}
        color={color}
        ratio={totalCount > 0 ? completedCount / totalCount : 0}
      />

      {/* Footer */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-secondary)] tabular-nums">
          {completedCount}/{totalCount} done
        </span>

        {justCreated ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCustomize();
            }}
            className="rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-[10px] font-medium text-white/90 hover:bg-white/[0.14]"
          >
            Customize
          </button>
        ) : (
          <span className="text-xs text-white/40 tabular-nums">{stats.streak}d</span>
        )}
      </div>
    </motion.div>
  );
}
