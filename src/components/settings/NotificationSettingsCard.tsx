import { useState } from 'react';
import { Bell, BellOff, Smartphone } from 'lucide-react';
import { useLevelup } from '../../store/LevelupContext';
import { ensureNotificationServiceWorker } from '../../utils/notifications';
import { CategoryIcon } from '../ui/CategoryIcon';
import { Modal } from '../ui/Modal';

export function NotificationSettingsCard() {
  const { state, updateNotificationSettings } = useLevelup();
  const notif = state.notificationSettings;
  const [prePromptOpen, setPrePromptOpen] = useState(false);

  const sortedCategories = [...state.categories].sort((a, b) => a.order - b.order);

  const handleToggleMaster = () => {
    if (notif.enabled) {
      updateNotificationSettings({ enabled: false });
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        ensureNotificationServiceWorker();
        updateNotificationSettings({ enabled: true, permissionAsked: true });
        return;
      }
    }
    setPrePromptOpen(true);
  };

  const handleConfirmPermission = async () => {
    setPrePromptOpen(false);
    await ensureNotificationServiceWorker();

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        updateNotificationSettings({
          permissionAsked: true,
          enabled: perm === 'granted' || perm === 'default',
        });
        return;
      } catch {
        // Fallback to in-app reminders if Notification API throws
      }
    }
    updateNotificationSettings({ permissionAsked: true, enabled: true });
  };

  const toggleMutedCategory = (catId: string) => {
    const exists = notif.mutedCategoryIds.includes(catId);
    const mutedCategoryIds = exists
      ? notif.mutedCategoryIds.filter((id) => id !== catId)
      : [...notif.mutedCategoryIds, catId];
    updateNotificationSettings({ mutedCategoryIds });
  };

  return (
    <>
      <section className="widget-tile widget-tile-density space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {notif.enabled ? (
              <Bell size={16} strokeWidth={1.5} className="text-[var(--accent-color)]" />
            ) : (
              <BellOff size={16} strokeWidth={1.5} className="text-white/45" />
            )}
            <div>
              <h2 className="text-sm font-medium text-[var(--text-primary)]">Notifications</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Task reminders, streak nudges & briefing
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={notif.enabled}
            onClick={handleToggleMaster}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition active:scale-95 ${
              notif.enabled
                ? 'primary-pill-btn'
                : 'border border-white/10 bg-white/[0.04] text-[var(--text-secondary)]'
            }`}
          >
            {notif.enabled ? 'On' : 'Off'}
          </button>
        </div>

        {/* Evening streak nudge & Morning briefing */}
        <div className="space-y-3 border-t border-white/[0.06] pt-3">
          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={notif.eveningEnabled}
                onChange={(e) =>
                  updateNotificationSettings({ eveningEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#4C8DFF]"
              />
              <span>Evening streak-at-risk nudge</span>
            </label>
            <input
              type="time"
              aria-label="Evening reminder time"
              value={notif.eveningTime}
              onChange={(e) =>
                updateNotificationSettings({ eveningTime: e.target.value })
              }
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={notif.morningEnabled}
                onChange={(e) =>
                  updateNotificationSettings({ morningEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#4C8DFF]"
              />
              <span>Morning briefing</span>
            </label>
            <input
              type="time"
              aria-label="Morning briefing time"
              value={notif.morningTime}
              onChange={(e) =>
                updateNotificationSettings({ morningTime: e.target.value })
              }
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          {/* Quiet Hours */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-xs text-[var(--text-secondary)]">Quiet hours</span>
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="time"
                aria-label="Quiet hours start"
                value={notif.quietHoursStart}
                onChange={(e) =>
                  updateNotificationSettings({ quietHoursStart: e.target.value })
                }
                className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
              />
              <span className="text-white/35">to</span>
              <input
                type="time"
                aria-label="Quiet hours end"
                value={notif.quietHoursEnd}
                onChange={(e) =>
                  updateNotificationSettings({ quietHoursEnd: e.target.value })
                }
                className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Per-category mute */}
        <div className="space-y-2 border-t border-white/[0.06] pt-3">
          <span className="block text-xs text-[var(--text-secondary)]">
            Mute by category
          </span>
          <div className="flex flex-wrap gap-1.5">
            {sortedCategories.map((cat) => {
              const muted = notif.mutedCategoryIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleMutedCategory(cat.id)}
                  aria-pressed={muted}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition ${
                    muted
                      ? 'border-[#FF5A4F]/35 bg-[#FF5A4F]/15 text-[#FF5A4F]'
                      : 'border-white/10 bg-white/[0.03] text-[var(--text-secondary)]'
                  }`}
                >
                  <CategoryIcon iconKey={cat.emoji} size={12} />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Home screen install note */}
        <div className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-[11px] text-[var(--text-secondary)]">
          <Smartphone size={14} strokeWidth={1.5} className="mt-0.5 shrink-0" />
          <span>
            Reminders are most reliable when Levelup is installed to your home screen.
          </span>
        </div>
      </section>

      {/* Friendly In-App Pre-Prompt (never shown on first load) */}
      <Modal
        open={prePromptOpen}
        onClose={() => setPrePromptOpen(false)}
        title="Stay on track gently"
        subtitle="Why notifications help"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Enable reminders to get gentle task pings at your scheduled times and an evening nudge only when your streak is at risk. Quiet hours are always respected.
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setPrePromptOpen(false)}
              className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
            >
              Not now
            </button>
            <button
              type="button"
              autoFocus
              onClick={handleConfirmPermission}
              className="primary-pill-btn flex-1 py-3"
            >
              Allow alerts
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
