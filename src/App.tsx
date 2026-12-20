import { useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { BadgeUnlockBanner } from './components/badges/BadgeUnlockBanner';
import { CategoriesScreen } from './components/categories/CategoriesScreen';
import { AppShell } from './components/layout/AppShell';
import { OnboardingFlow } from './components/onboarding/OnboardingFlow';
import { ProfileScreen } from './components/profile/ProfileScreen';
import { ProgressScreen } from './components/progress/ProgressScreen';
import { TodayScreen } from './components/today/TodayScreen';
import { FloatingXpOverlay } from './components/ui/FloatingXp';
import { LevelUpModal } from './components/ui/LevelUpModal';
import { UndoToast } from './components/ui/UndoToast';
import { LevelupProvider, useLevelup } from './store/LevelupContext';
import type { TabId } from './types/models';

function LevelupAppContent() {
  const {
    state,
    floatingXpQueue,
    levelUpQueue,
    badgeUnlockQueue,
    activeUndoToast,
    dismissFloatingXp,
    dismissLevelUp,
    consumeBadgeBanner,
    performUndo,
    dismissUndoToast,
  } = useLevelup();
  const [activeTab, setActiveTab] = useState<TabId>('today');

  const animLevel = state.settings.theme?.animationLevel ?? 'full';
  const reducedMotionMode =
    animLevel === 'off' ? 'always' : animLevel === 'reduced' ? 'always' : 'user';

  return (
    <MotionConfig reducedMotion={reducedMotionMode}>
      <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
        <BadgeUnlockBanner
          badgeIds={badgeUnlockQueue}
          onConsume={consumeBadgeBanner}
        />

        <FloatingXpOverlay events={floatingXpQueue} onDismiss={dismissFloatingXp} />

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            {activeTab === 'today' && <TodayScreen />}
            {activeTab === 'categories' && <CategoriesScreen />}
            {activeTab === 'progress' && <ProgressScreen />}
            {activeTab === 'profile' && <ProfileScreen />}
          </motion.div>
        </AnimatePresence>

        <UndoToast
          toast={activeUndoToast}
          onUndo={performUndo}
          onExpire={dismissUndoToast}
        />

        <LevelUpModal
          event={levelUpQueue[0] ?? null}
          onDismiss={dismissLevelUp}
        />

        {!state.onboardingDone && (
          <OnboardingFlow
            mode="first-launch"
            onFinish={() => setActiveTab('today')}
          />
        )}
      </AppShell>
    </MotionConfig>
  );
}

export function App() {
  return (
    <LevelupProvider>
      <LevelupAppContent />
    </LevelupProvider>
  );
}

export default App;
