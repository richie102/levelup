import { useEffect, useId, useRef } from 'react';
import { motion } from 'framer-motion';
import { Pin, X } from 'lucide-react';
import { RARITY_STYLE, type EvaluatedBadge } from '../../utils/badges';
import { formatDisplayDate } from '../../utils/date';
import { BadgeEmblem } from './BadgeEmblem';

interface BadgeDetailSheetProps {
  badge: EvaluatedBadge | null;
  pinnedCount: number;
  onClose: () => void;
  onTogglePin: (badgeId: string) => void;
}

export function BadgeDetailSheet({
  badge,
  pinnedCount,
  onClose,
  onTogglePin,
}: BadgeDetailSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (badge && !dialog.open) {
      dialog.showModal();
    } else if (!badge && dialog.open) {
      dialog.close();
    }
  }, [badge]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onCloseEvent = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', onCloseEvent);
    return () => dialog.removeEventListener('close', onCloseEvent);
  }, [onClose]);

  const rarity = badge ? RARITY_STYLE[badge.def.rarity] : RARITY_STYLE.common;
  const isPinned = Boolean(badge?.record?.pinned);
  const canPin = Boolean(badge?.unlocked && (isPinned || pinnedCount < 3));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      style={{ maxWidth: '28rem', width: '100%' }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto rounded-t-[36px] p-0 outline-none"
    >
      {badge && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          className="widget-sheet rounded-t-[36px] px-6 pt-3 pb-[max(2rem,env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />

          <div className="flex items-start justify-between">
            <span
              className="rounded-full border px-3 py-1 text-[11px] font-medium"
              style={{
                color: rarity.color,
                borderColor: `${rarity.color}44`,
                backgroundColor: `${rarity.color}14`,
              }}
            >
              {rarity.label}
            </span>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close badge details"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/60 hover:text-white"
            >
              <X size={15} strokeWidth={1.5} />
            </button>
          </div>

          <div className="my-5 flex flex-col items-center text-center">
            <div
              className="mb-4 flex h-24 w-24 items-center justify-center rounded-full border border-white/10 bg-white/[0.03]"
              style={{
                boxShadow: badge.unlocked ? `0 0 32px ${rarity.glow}` : 'none',
              }}
            >
              <BadgeEmblem
                emblemKey={badge.def.emblemKey}
                rarity={badge.def.rarity}
                unlocked={badge.unlocked}
                size={48}
              />
            </div>

            <h1 id={titleId} className="text-xl font-medium text-[var(--text-primary)]">
              {badge.def.name}
            </h1>
            <p className="mt-1.5 max-w-xs text-sm text-[var(--text-secondary)]">
              {badge.def.description}
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Requirement</span>
              <span className="font-medium text-[var(--text-primary)]">
                {badge.def.requirement}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-secondary)]">
                {badge.unlocked ? 'Unlocked' : 'Progress'}
              </span>
              <span className="font-medium text-[var(--text-primary)] tabular-nums">
                {badge.unlocked && badge.record?.unlockedAt
                  ? formatDisplayDate(badge.record.unlockedAt.slice(0, 10))
                  : `${badge.current}/${badge.target} ${badge.def.unit}`.trim()}
              </span>
            </div>

            {!badge.unlocked && (
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.round(badge.ratio * 100)}%`,
                    backgroundColor: rarity.color,
                  }}
                />
              </div>
            )}
          </div>

          {badge.unlocked && (
            <button
              type="button"
              disabled={!canPin}
              onClick={() => onTogglePin(badge.def.id)}
              className={`mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-medium transition active:scale-[0.97] ${
                isPinned
                  ? 'primary-pill-btn'
                  : 'border border-white/15 bg-white/[0.05] text-[var(--text-primary)] disabled:opacity-40'
              }`}
            >
              <Pin size={14} strokeWidth={1.5} />
              <span>
                {isPinned
                  ? 'Pinned to profile'
                  : pinnedCount >= 3
                    ? '3 badges pinned (max)'
                    : 'Pin to profile'}
              </span>
            </button>
          )}
        </motion.div>
      )}
    </dialog>
  );
}
