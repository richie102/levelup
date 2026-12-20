import { useEffect, useRef, useState } from 'react';
import { Download, HardDrive, RotateCcw, ShieldAlert, Upload } from 'lucide-react';
import { useLevelup } from '../../store/LevelupContext';
import { migrateAndValidateBackup } from '../../store/storage';
import type { PersistedState } from '../../types/models';
import { BADGE_DEFINITIONS } from '../../utils/badges';
import { WEEKDAY_LABELS } from '../../utils/date';
import { OnboardingFlow } from '../onboarding/OnboardingFlow';
import { Modal } from '../ui/Modal';
import { NotificationSettingsCard } from './NotificationSettingsCard';

export function SettingsScreen() {
  const {
    state,
    todayKey,
    updateSettings,
    toggleRestDay,
    exportJson,
    applyValidatedState,
    resetAllData,
    debugAddXp,
    debugAdvanceDay,
    debugUnlockBadge,
  } = useLevelup();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [importPreview, setImportPreview] = useState<{
    state: PersistedState;
    sourceVersion: number;
    fileName: string;
  } | null>(null);
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);
  const [replayConfirmOpen, setReplayConfirmOpen] = useState(false);
  const [replayActive, setReplayActive] = useState(false);
  const [versionTapCount, setVersionTapCount] = useState(0);
  const [debugOpen, setDebugOpen] = useState(false);
  const [debugBadgeId, setDebugBadgeId] = useState(BADGE_DEFINITIONS[0].id);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      navigator.storage
        .persisted()
        .then((res) => setStoragePersisted(res))
        .catch(() => setStoragePersisted(null));
    }
  }, []);

  const daysSinceBackup = state.lastBackupAt
    ? Math.floor(
        (Date.now() - new Date(state.lastBackupAt).getTime()) / (1000 * 60 * 60 * 24)
      )
    : null;
  const needsBackupReminder =
    daysSinceBackup === null || daysSinceBackup >= 14;

  const handleExport = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `levelup-backup-${todayKey}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage({
      type: 'ok',
      text: `Exported levelup-backup-${todayKey}.json`,
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = migrateAndValidateBackup(parsed);
      if (!result.ok) {
        setStatusMessage({ type: 'err', text: result.error });
      } else {
        setImportPreview({
          state: result.state,
          sourceVersion: result.sourceVersion,
          fileName: file.name,
        });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Could not parse JSON file.' });
    }
    e.target.value = '';
  };

  const handleConfirmRestore = () => {
    if (!importPreview) return;
    applyValidatedState(importPreview.state);
    setImportPreview(null);
    setStatusMessage({
      type: 'ok',
      text: `Restored backup from ${importPreview.fileName} (v${importPreview.sourceVersion}).`,
    });
  };

  return (
    <div className="space-y-4">
      <section className="widget-tile widget-tile-density space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-sm font-medium text-[var(--text-primary)]">
              Streak Threshold
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Minimum daily tasks completed to extend your streak
            </p>
          </div>
          <span className="hero-num text-4xl">{state.settings.streakThreshold}%</span>
        </div>

        <input
          type="range"
          min={10}
          max={100}
          step={5}
          aria-label="Streak threshold percentage"
          value={state.settings.streakThreshold}
          onChange={(e) => updateSettings({ streakThreshold: Number(e.target.value) })}
          className="w-full cursor-pointer"
          style={{ accentColor: 'var(--accent-color)' }}
        />

        <div className="flex justify-between text-[11px] text-white/35">
          <span>10%</span>
          <span>70%</span>
          <span>100%</span>
        </div>
      </section>

      {/* Planned Rest Days */}
      <section className="widget-tile widget-tile-density space-y-3">
        <div>
          <h2 className="text-sm font-medium text-[var(--text-primary)]">
            Planned Rest Days
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Selected weekdays never break your streak
          </p>
        </div>
        <div className="flex justify-between gap-1.5">
          {WEEKDAY_LABELS.map((item) => {
            const active = state.restDays.includes(item.day);
            return (
              <button
                key={item.day}
                type="button"
                onClick={() => toggleRestDay(item.day)}
                aria-pressed={active}
                aria-label={`${item.label} rest day`}
                className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs transition active:scale-90 ${
                  active
                    ? 'primary-pill-btn border-transparent'
                    : 'border-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {item.short}
              </button>
            );
          })}
        </div>
      </section>

      <NotificationSettingsCard />

      {/* Backup + Restore */}
      <section className="widget-tile widget-tile-density space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-[var(--text-primary)]">
              Backup &amp; Restore
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {state.lastBackupAt
                ? `Last backup: ${state.lastBackupAt.slice(0, 10)}`
                : 'No backup exported yet'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] text-[var(--text-secondary)]">
            <HardDrive size={11} strokeWidth={1.5} />
            <span>
              {storagePersisted === true ? 'Persistent' : 'Local v2'}
            </span>
          </span>
        </div>

        {/* Gentle 14-day auto-backup reminder */}
        {needsBackupReminder && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#4C8DFF]/25 bg-[#4C8DFF]/[0.08] px-3.5 py-2.5">
            <p className="text-xs text-[var(--text-primary)]">
              {daysSinceBackup === null
                ? 'Back up your progress to a JSON file.'
                : `No backup in ${daysSinceBackup} days — export a copy.`}
            </p>
            <button
              type="button"
              onClick={handleExport}
              className="shrink-0 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)]"
            >
              Backup
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] text-xs font-medium text-[var(--text-primary)] transition hover:bg-white/[0.08] active:scale-[0.97]"
          >
            <Download size={14} strokeWidth={1.5} />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] text-xs font-medium text-[var(--text-primary)] transition hover:bg-white/[0.08] active:scale-[0.97]"
          >
            <Upload size={14} strokeWidth={1.5} />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {statusMessage && (
          <p
            className={`rounded-2xl border px-4 py-2.5 text-xs ${
              statusMessage.type === 'ok'
                ? 'border-[#3DDC97]/30 bg-[#3DDC97]/10 text-[#3DDC97]'
                : 'border-[#FF5A4F]/30 bg-[#FF5A4F]/10 text-[#FF5A4F]'
            }`}
          >
            {statusMessage.text}
          </p>
        )}

        <button
          type="button"
          onClick={() => setReplayConfirmOpen(true)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.04] text-xs font-medium text-[var(--text-primary)] transition hover:bg-white/[0.08] active:scale-[0.97]"
        >
          <span>Replay onboarding</span>
        </button>

        <button
          type="button"
          onClick={() => setResetStep(1)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#FF5A4F]/30 bg-[#FF5A4F]/10 text-xs font-medium text-[#FF5A4F] transition hover:bg-[#FF5A4F]/20 active:scale-[0.97]"
        >
          <RotateCcw size={14} strokeWidth={1.5} />
          <span>Reset All Data</span>
        </button>
      </section>

      {/* Version Tap Trigger (7 taps reveals Debug Panel) */}
      <div className="pt-1 text-center">
        <button
          type="button"
          onClick={() => {
            setVersionTapCount((c) => {
              const next = c + 1;
              if (next >= 7) {
                setDebugOpen(true);
                return 0;
              }
              return next;
            });
          }}
          className="text-[11px] text-white/30 hover:text-white/50"
        >
          Version 3.0{versionTapCount > 2 && !debugOpen ? ` (${7 - versionTapCount})` : ''}
        </button>
      </div>

      {/* Hidden Developer Debug Panel */}
      {debugOpen && (
        <section className="widget-tile widget-tile-density space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">
              Debug Tools
            </h2>
            <span className="text-xs text-[var(--text-secondary)]">
              Date: {todayKey}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => debugAddXp(100)}
              className="rounded-full border border-white/12 bg-white/[0.04] py-2 text-xs text-[var(--text-primary)]"
            >
              +100 XP
            </button>
            <button
              type="button"
              onClick={() => debugAdvanceDay()}
              className="rounded-full border border-white/12 bg-white/[0.04] py-2 text-xs text-[var(--text-primary)]"
            >
              Advance +1 day
            </button>
          </div>

          <div className="flex gap-2">
            <select
              aria-label="Select badge to unlock"
              value={debugBadgeId}
              onChange={(e) => setDebugBadgeId(e.target.value)}
              className="flex-1 rounded-full border border-white/12 bg-[#171719] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
            >
              {BADGE_DEFINITIONS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.rarity})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => debugUnlockBadge(debugBadgeId)}
              className="primary-pill-btn px-4 py-2 text-xs"
            >
              Unlock
            </button>
          </div>
        </section>
      )}

      {/* Replay Onboarding Confirmation Modal */}
      <Modal
        open={replayConfirmOpen}
        onClose={() => setReplayConfirmOpen(false)}
        title="Replay onboarding?"
        subtitle="Adds missing selected categories without deleting existing data"
      >
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setReplayConfirmOpen(false)}
            className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
          >
            Cancel
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              setReplayConfirmOpen(false);
              setReplayActive(true);
            }}
            className="primary-pill-btn flex-1 py-3"
          >
            Continue
          </button>
        </div>
      </Modal>

      {replayActive && (
        <OnboardingFlow
          mode="replay"
          onFinish={() => {
            setReplayActive(false);
            setStatusMessage({ type: 'ok', text: 'Selected goals added.' });
          }}
        />
      )}

      {/* Import Preview & Confirmation Modal */}
      <Modal
        open={Boolean(importPreview)}
        onClose={() => setImportPreview(null)}
        title="Restore Backup?"
        subtitle={
          importPreview
            ? `${importPreview.fileName} · schema v${importPreview.sourceVersion}`
            : undefined
        }
      >
        {importPreview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Categories</p>
                <p className="hero-num mt-1 text-2xl">
                  {importPreview.state.categories.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Tasks</p>
                <p className="hero-num mt-1 text-2xl">
                  {importPreview.state.tasks.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Completions</p>
                <p className="hero-num mt-1 text-2xl">
                  {importPreview.state.completions.length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Reviews</p>
                <p className="hero-num mt-1 text-2xl">
                  {Object.keys(importPreview.state.reviews).length}
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--text-secondary)]">
              This will replace your current local data with the contents of this backup.
            </p>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                autoFocus
                onClick={handleConfirmRestore}
                className="primary-pill-btn flex-1 py-3"
              >
                Confirm restore
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Double-confirmation Reset Modal */}
      <Modal
        open={resetStep > 0}
        onClose={() => setResetStep(0)}
        title={resetStep === 1 ? 'Reset all data?' : 'Confirm permanent reset'}
        subtitle={
          resetStep === 1
            ? 'Step 1 of 2 · Clears all logs, quests, and reviews'
            : 'Step 2 of 2 · This cannot be undone'
        }
      >
        <div className="space-y-4 pt-1">
          {resetStep === 2 && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#FF5A4F]/30 bg-[#FF5A4F]/10 px-3.5 py-3 text-xs text-[#FF5A4F]">
              <ShieldAlert size={16} strokeWidth={1.5} className="shrink-0" />
              <span>
                All completions, streaks, quests, weekly reviews, and custom groups will be wiped.
              </span>
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={() => setResetStep(0)}
              className="flex-1 rounded-full border border-white/12 py-3 text-sm text-[var(--text-secondary)]"
            >
              Cancel
            </button>

            {resetStep === 1 ? (
              <button
                type="button"
                onClick={() => setResetStep(2)}
                className="primary-pill-btn flex-1 py-3"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setResetStep(0);
                  setStatusMessage({ type: 'ok', text: 'All data reset to defaults.' });
                }}
                className="flex-1 rounded-full bg-[#FF5A4F] py-3 text-sm font-semibold text-white"
              >
                Erase everything
              </button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
