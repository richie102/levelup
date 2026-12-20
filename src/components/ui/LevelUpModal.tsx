import { motion } from 'framer-motion';
import type { LevelUpEvent } from '../../types/models';
import { Modal } from './Modal';
import { RollingNumber } from './RollingNumber';

interface LevelUpModalProps {
  event: LevelUpEvent | null;
  onDismiss: () => void;
}

export function LevelUpModal({ event, onDismiss }: LevelUpModalProps) {
  return (
    <Modal
      open={Boolean(event)}
      onClose={onDismiss}
      title={event?.title ?? 'Level Up'}
      subtitle={event?.scope === 'global' ? 'Global progression' : 'Category progression'}
    >
      {event && (
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: [0.94, 1.03, 1], opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          className="flex flex-col items-center py-4 text-center"
        >
          <div className="relative mb-5 flex h-32 w-32 items-center justify-center rounded-full border border-white/10 bg-[#141416]">
            <motion.div
              animate={{ opacity: [0.45, 0.9, 0.45], scale: [0.96, 1.04, 0.96] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                boxShadow: '0 0 36px rgba(76, 141, 255, 0.35), inset 0 0 22px rgba(76, 141, 255, 0.22)',
              }}
            />
            <RollingNumber
              value={event.newLevel}
              className="hero-num text-[64px]"
            />
          </div>

          <p className="text-sm text-white/60">
            Level {event.newLevel} unlocked
          </p>

          <button
            type="button"
            onClick={onDismiss}
            autoFocus
            className="primary-pill-btn mt-6 w-full py-3.5 transition active:scale-[0.97]"
          >
            Continue
          </button>
        </motion.div>
      )}
    </Modal>
  );
}
