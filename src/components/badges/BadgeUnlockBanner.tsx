import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BADGE_DEFINITIONS, RARITY_STYLE } from '../../utils/badges';
import { BadgeEmblem } from './BadgeEmblem';

interface BadgeUnlockBannerProps {
  badgeIds: string[];
  onConsume: (badgeId: string) => void;
}

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

export function BadgeUnlockBanner({ badgeIds, onConsume }: BadgeUnlockBannerProps) {
  const currentId = badgeIds[0] ?? null;
  const def = currentId
    ? BADGE_DEFINITIONS.find((b) => b.id === currentId) ?? null
    : null;

  useEffect(() => {
    if (!currentId) return;
    const timer = window.setTimeout(() => onConsume(currentId), 3000);
    return () => window.clearTimeout(timer);
  }, [currentId, onConsume]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(0.9rem,env(safe-area-inset-top))] z-50 mx-auto flex max-w-md justify-center px-4"
    >
      <AnimatePresence mode="wait">
        {def && (
          <motion.div
            key={def.id}
            initial={{ opacity: 0, y: -36, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.96 }}
            transition={SPRING}
            className="widget-tile flex w-full max-w-[340px] items-center gap-3.5 rounded-full px-4 py-2.5"
            style={{
              boxShadow: `0 12px 32px rgba(0,0,0,0.55), 0 0 22px ${RARITY_STYLE[def.rarity].glow}`,
            }}
          >
            {/* Emblem with single ring sweep */}
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 40 40"
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              >
                <motion.circle
                  cx="20"
                  cy="20"
                  r="18"
                  fill="none"
                  stroke={RARITY_STYLE[def.rarity].color}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 1 }}
                  animate={{ pathLength: 1, opacity: [1, 1, 0.3] }}
                  transition={{ duration: 1.0, ease: 'easeOut' }}
                />
              </svg>
              <BadgeEmblem
                emblemKey={def.emblemKey}
                rarity={def.rarity}
                unlocked
                size={24}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium uppercase tracking-wider text-white/50">
                Badge Unlocked · {RARITY_STYLE[def.rarity].label}
              </p>
              <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                {def.name}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
