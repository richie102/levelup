import { motion } from 'framer-motion';
import { BarChart2, CheckCircle2, LayoutGrid, User } from 'lucide-react';
import { useLevelup } from '../../store/LevelupContext';
import type { TabId } from '../../types/models';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; icon: typeof CheckCircle2 }[] = [
  { id: 'today', label: 'Today', icon: CheckCircle2 },
  { id: 'categories', label: 'Categories', icon: LayoutGrid },
  { id: 'progress', label: 'Progress', icon: BarChart2 },
  { id: 'profile', label: 'Profile', icon: User },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const { unseenBadgeCount } = useLevelup();

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-md justify-center px-5 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div
        className="flex w-full max-w-[296px] items-center justify-around rounded-full border border-white/[0.08] px-3 py-1.5 backdrop-blur-xl"
        style={{
          background:
            'linear-gradient(145deg, rgba(30,30,32,0.88) 0%, rgba(16,16,18,0.92) 100%)',
          boxShadow:
            '0 16px 36px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)',
        }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const showDot = tab.id === 'profile' && unseenBadgeCount > 0;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onSelectTab(tab.id)}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex h-11 w-12 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Icon
                size={20}
                strokeWidth={1.5}
                className="transition-all duration-200"
                style={{
                  color: isActive ? '#F5F5F5' : 'rgba(255, 255, 255, 0.38)',
                  filter: isActive
                    ? 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.55))'
                    : 'none',
                }}
              />
              {showDot && (
                <span
                  aria-label="New badge unlocked"
                  className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#4C8DFF]"
                  style={{ boxShadow: '0 0 6px rgba(76,141,255,0.9)' }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
