import { motion } from 'framer-motion';
import { Snowflake } from 'lucide-react';
import { formatDisplayDate } from '../../utils/date';
import { Modal } from '../ui/Modal';

interface FreezeModalProps {
  open: boolean;
  onClose: () => void;
  targetDateKey: string;
  freezesRemaining: number;
  isAlreadyFrozen: boolean;
  isAutoPrompt?: boolean;
  onApplyFreeze: (dateKey: string) => void;
}

export function FreezeModal({
  open,
  onClose,
  targetDateKey,
  freezesRemaining,
  isAlreadyFrozen,
  isAutoPrompt = false,
  onApplyFreeze,
}: FreezeModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isAutoPrompt
          ? 'Use a freeze to save your streak?'
          : 'Streak Freeze'
      }
      subtitle={`${formatDisplayDate(targetDateKey)} · ${freezesRemaining} left this week`}
    >
      <div className="flex flex-col items-center space-y-5 py-2 text-center">
        <motion.div
          animate={{ scale: [0.96, 1.04, 0.96] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-20 w-20 items-center justify-center rounded-full border border-[#4C8DFF]/30 bg-[#4C8DFF]/15 text-[#4C8DFF]"
          style={{ boxShadow: '0 0 28px rgba(76, 141, 255, 0.28)' }}
        >
          <Snowflake size={30} strokeWidth={1.5} />
        </motion.div>

        <div className="space-y-1.5">
          <p className="text-sm text-[var(--text-primary)]">
            {isAlreadyFrozen
              ? `${formatDisplayDate(targetDateKey)} is already protected by a freeze.`
              : freezesRemaining > 0
                ? `Protect your streak on ${formatDisplayDate(targetDateKey)}. You get 2 freezes every week, resetting Monday.`
                : 'No freezes remaining this week. Freezes reset every Monday.'}
          </p>
        </div>

        <div className="flex w-full gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
          >
            {isAlreadyFrozen || freezesRemaining === 0 ? 'Close' : 'Skip'}
          </button>

          {!isAlreadyFrozen && freezesRemaining > 0 && (
            <button
              type="button"
              autoFocus
              onClick={() => {
                onApplyFreeze(targetDateKey);
                onClose();
              }}
              className="primary-pill-btn flex-1 py-3"
            >
              Use freeze ({freezesRemaining})
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
