import { useEffect, useState } from 'react';
import { useLevelup } from '../store/LevelupContext';
import {
  buildTodayReminders,
  dispatchBrowserNotification,
  ensureNotificationServiceWorker,
  getNowHHMM,
  getSentKeysForDate,
  isTimeInQuietHours,
  markSentKeyForDate,
  type ReminderCandidate,
} from '../utils/notifications';

export function useNotificationScheduler() {
  const { state, todayKey } = useLevelup();
  const [missedReminders, setMissedReminders] = useState<ReminderCandidate[]>([]);

  // On launch (and when notificationSettings enabled changes), detect reminders missed earlier today
  useEffect(() => {
    if (!state.notificationSettings.enabled) {
      setMissedReminders([]);
      return;
    }

    ensureNotificationServiceWorker();

    const nowHHMM = getNowHHMM();
    const sent = getSentKeysForDate(todayKey);
    const candidates = buildTodayReminders(state, todayKey);
    const missed = candidates.filter((c) => {
      if (sent.has(c.id)) return false;
      // Missed if scheduled at least 2 minutes before current time
      const [ch, cm] = c.timeHHMM.split(':').map(Number);
      const [nh, nm] = nowHHMM.split(':').map(Number);
      return nh * 60 + nm - (ch * 60 + cm) >= 2;
    });

    if (missed.length > 0) {
      setMissedReminders(missed);
      for (const m of missed) {
        markSentKeyForDate(todayKey, m.id);
      }
    }
    // Intentionally run primarily on mount / date / enabled toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey, state.notificationSettings.enabled]);

  // Live scheduler every 30s while app is open
  useEffect(() => {
    if (!state.notificationSettings.enabled) return;

    const checkDue = () => {
      const nowHHMM = getNowHHMM();
      const { quietHoursStart, quietHoursEnd } = state.notificationSettings;
      if (isTimeInQuietHours(nowHHMM, quietHoursStart, quietHoursEnd)) return;

      const sent = getSentKeysForDate(todayKey);
      const candidates = buildTodayReminders(state, todayKey);
      for (const item of candidates) {
        if (sent.has(item.id)) continue;
        if (item.timeHHMM === nowHHMM) {
          markSentKeyForDate(todayKey, item.id);
          dispatchBrowserNotification(item.title, item.body, item.id);
        }
      }
    };

    checkDue();
    const id = window.setInterval(checkDue, 30_000);
    return () => window.clearInterval(id);
  }, [state, todayKey]);

  const dismissMissed = () => setMissedReminders([]);

  return { missedReminders, dismissMissed };
}
