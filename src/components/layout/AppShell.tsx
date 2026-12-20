import type { ReactNode } from 'react';
import type { TabId } from '../../types/models';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  children: ReactNode;
}

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  return (
    <div className="canvas-noise min-h-dvh w-full overflow-x-hidden text-[#F5F5F5]">
      <main className="mx-auto min-h-dvh max-w-md px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(8.5rem,calc(7rem+env(safe-area-inset-bottom)))]">
        {children}
      </main>
      <BottomNav activeTab={activeTab} onSelectTab={onSelectTab} />
    </div>
  );
}
