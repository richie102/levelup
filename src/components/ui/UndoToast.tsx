import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface UndoToastItem {
  id: string;
  label: string;
}

interface UndoToastProps {
  toast: UndoToastItem | null;
  onUndo: () => void;
  onExpire: (id: string) => void;
}

const SPRING = { type: 'spring' as const, stiffness: 300, damping: 28 };

export function UndoToast({ toast, onUndo, onExpire }: UndoToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => onExpire(toast.id), 5000);
    return () => window.clearTimeout(timer);
  }, [toast, onExpire]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[max(5.5rem,calc(4.75rem+env(safe-area-inset-bottom)))] z-40 mx-auto flex max-w-md justify-center px-5"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={SPRING}
            className="widget-tile pointer-events-auto relative w-full max-w-[320px] overflow-hidden rounded-full px-4 py-2.5"
            style={{ boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)' }}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                {toast.label}
              </span>
              <button
                type="button"
                onClick={onUndo}
                className="primary-pill-btn shrink-0 px-3.5 py-1 text-xs transition active:scale-95"
              >
                Undo
              </button>
            </div>

            {/* Thin 5-second draining bar */}
            <motion.div
              key={`bar-${toast.id}`}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 5, ease: 'linear' }}
              style={{
                transformOrigin: 'left center',
                backgroundColor: 'var(--accent-color)',
              }}
              className="absolute inset-x-0 bottom-0 h-[2px]"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
