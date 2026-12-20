import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface RollingNumberProps {
  value: number | string;
  className?: string;
}

export function RollingNumber({ value, className = '' }: RollingNumberProps) {
  const prefersReduced = useReducedMotion();
  const str = String(value);

  if (prefersReduced) {
    return <span className={className}>{str}</span>;
  }

  return (
    <span className={`inline-flex overflow-hidden ${className}`}>
      {str.split('').map((char, idx) => (
        <span
          key={`${idx}-${str.length}`}
          className="relative inline-block overflow-hidden"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={char}
              initial={{ y: '45%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-45%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="inline-block"
            >
              {char}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
