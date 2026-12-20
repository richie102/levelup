import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { FloatingXpEvent } from '../../types/models';

interface FloatingXpProps {
  events: FloatingXpEvent[];
  onDismiss: (id: string) => void;
}

function FloatingXpItem({
  event,
  onDismiss,
}: {
  event: FloatingXpEvent;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(event.id), 1250);
    return () => window.clearTimeout(timer);
  }, [event.id, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className="flex items-center gap-2 rounded-full border border-white/10 bg-[#1B1B1D]/90 px-4 py-1.5 backdrop-blur-md"
      style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.45)' }}
    >
      <span className="text-sm font-medium text-[#3DDC97]">+{event.xp}</span>
      <span className="text-xs text-white/50">{event.label}</span>
    </motion.div>
  );
}

export function FloatingXpOverlay({ events, onDismiss }: FloatingXpProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-40 mx-auto flex max-w-md flex-col items-center gap-1.5 px-4"
    >
      <AnimatePresence mode="popLayout">
        {events.slice(-2).map((ev) => (
          <FloatingXpItem key={ev.id} event={ev} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}
