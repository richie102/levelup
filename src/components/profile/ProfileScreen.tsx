import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, Pencil } from 'lucide-react';
import { useDerivedStats } from '../../hooks/useDerivedStats';
import { useLevelup } from '../../store/LevelupContext';
import {
  BADGE_GROUPS,
  evaluateAllBadges,
  RARITY_STYLE,
  type EvaluatedBadge,
} from '../../utils/badges';
import { formatDisplayDate } from '../../utils/date';
import {
  ARCHETYPE_CATALOG,
  computeActivityMetrics,
  deriveArchetype,
  getRankTitle,
} from '../../utils/profileStats';
import { BadgeDetailSheet } from '../badges/BadgeDetailSheet';
import { BadgeEmblem } from '../badges/BadgeEmblem';
import { SettingsScreen } from '../settings/SettingsScreen';
import { Modal } from '../ui/Modal';
import { RollingNumber } from '../ui/RollingNumber';
import { AppearanceSection } from './AppearanceSection';
import { AvatarOrb, ORB_PRESETS, resizeAvatarImage } from './AvatarOrb';
import { CategoryRadarChart } from './CategoryRadarChart';

type ProfileTab = 'overview' | 'appearance' | 'settings';

export function ProfileScreen() {
  const {
    state,
    todayKey,
    updateProfileMeta,
    markBadgeSeen,
    toggleBadgePin,
  } = useLevelup();
  const { profile, sortedCategories, categoryStatsMap } = useDerivedStats();
  const [subTab, setSubTab] = useState<ProfileTab>('overview');
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [archetypeModalOpen, setArchetypeModalOpen] = useState(false);
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const meta = state.settings.profileMeta;

  const [draftName, setDraftName] = useState(meta.displayName);
  const [draftBio, setDraftBio] = useState(meta.bio);

  const activity = useMemo(
    () => computeActivityMetrics(state.tasks, state.completions, state.dayLogs),
    [state.tasks, state.completions, state.dayLogs]
  );

  const archetype = useMemo(
    () =>
      deriveArchetype(
        sortedCategories,
        categoryStatsMap,
        state.tasks,
        state.completions,
        meta.archetypeOverride
      ),
    [sortedCategories, categoryStatsMap, state.tasks, state.completions, meta.archetypeOverride]
  );

  const evaluatedBadges = useMemo(
    () => evaluateAllBadges(state, todayKey),
    [state, todayKey]
  );

  const pinnedBadges = useMemo(
    () => evaluatedBadges.filter((b) => b.unlocked && b.record?.pinned).slice(0, 3),
    [evaluatedBadges]
  );

  const selectedBadge: EvaluatedBadge | null = useMemo(
    () => evaluatedBadges.find((b) => b.def.id === selectedBadgeId) ?? null,
    [evaluatedBadges, selectedBadgeId]
  );

  const radarData = useMemo(
    () =>
      sortedCategories.map((c) => ({
        name: c.name,
        level: categoryStatsMap.get(c.id)?.levelProgress.level ?? 1,
      })),
    [sortedCategories, categoryStatsMap]
  );

  const rankTitle = getRankTitle(profile.level);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await resizeAvatarImage(file);
    if (dataUrl) {
      updateProfileMeta({ avatarType: 'photo', avatarPhotoDataUrl: dataUrl });
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between px-1">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">Identity &amp; preferences</p>
          <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">
            {subTab === 'overview'
              ? 'Profile'
              : subTab === 'appearance'
                ? 'Appearance'
                : 'Settings'}
          </h1>
        </div>

        <div className="flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {(
            [
              { id: 'overview', label: 'Profile' },
              { id: 'appearance', label: 'Style' },
              { id: 'settings', label: 'Data' },
            ] as { id: ProfileTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                subTab === t.id
                  ? 'primary-pill-btn'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {subTab === 'overview' && (
        <div className="space-y-5">
          {/* Profile Header Tile */}
          <section className="widget-tile widget-tile-density space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(meta.displayName);
                    setDraftBio(meta.bio);
                    setEditProfileOpen(true);
                  }}
                  aria-label="Edit avatar and profile"
                  className="relative"
                >
                  <AvatarOrb
                    avatarType={meta.avatarType}
                    orbId={meta.avatarOrbId}
                    photoUrl={meta.avatarPhotoDataUrl}
                    size={64}
                  />
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-xl font-medium text-[var(--text-primary)]">
                      {meta.displayName}
                    </h2>
                    <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      Lv.{profile.level} · {rankTitle}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {meta.bio || 'Tap edit to add a bio'}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setArchetypeModalOpen(true)}
                      className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-white/[0.1]"
                    >
                      {archetype.title}
                    </button>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {archetype.descriptor}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDraftName(meta.displayName);
                  setDraftBio(meta.bio);
                  setEditProfileOpen(true);
                }}
                aria-label="Edit profile"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Pencil size={14} strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
              <span className="text-[11px] text-[var(--text-secondary)]">
                Member since {formatDisplayDate(meta.memberSince)}
              </span>

              {/* Up to 3 pinned favorite badges */}
              {pinnedBadges.length > 0 && (
                <div className="flex items-center gap-1.5" aria-label="Pinned badges">
                  {pinnedBadges.map((pb) => (
                    <button
                      key={pb.def.id}
                      type="button"
                      onClick={() => setSelectedBadgeId(pb.def.id)}
                      title={pb.def.name}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.05]"
                    >
                      <BadgeEmblem
                        emblemKey={pb.def.emblemKey}
                        rarity={pb.def.rarity}
                        unlocked
                        size={16}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 5 Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <section className="widget-tile p-5">
              <p className="text-xs text-[var(--text-secondary)]">Total XP</p>
              <RollingNumber value={profile.xp} className="hero-num mt-2 text-4xl" />
            </section>
            <section className="widget-tile p-5">
              <p className="text-xs text-[var(--text-secondary)]">Level · {rankTitle}</p>
              <RollingNumber value={profile.level} className="hero-num mt-2 text-4xl" />
            </section>
            <section className="widget-tile p-5">
              <p className="text-xs text-[var(--text-secondary)]">Best Streak</p>
              <div className="mt-2 flex items-baseline gap-1">
                <RollingNumber value={profile.bestStreak} className="hero-num text-4xl" />
                <span className="hero-unit text-sm">days</span>
              </div>
            </section>
            <section className="widget-tile p-5">
              <p className="text-xs text-[var(--text-secondary)]">Active · Done</p>
              <div className="mt-2 flex items-baseline gap-1.5">
                <RollingNumber value={activity.daysActive} className="hero-num text-4xl" />
                <span className="hero-unit text-xs">d / {activity.tasksCompleted}</span>
              </div>
            </section>
          </div>

          {/* Category Radar Chart */}
          <section className="widget-tile widget-tile-density space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">Category Radar</h2>
              <span className="text-xs text-[var(--text-secondary)]">Levels</span>
            </div>
            <CategoryRadarChart data={radarData} />
          </section>

          {/* 24 Badges Section (Grouped, 3 columns, staggered fade-in) */}
          <section className="widget-tile widget-tile-density space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--text-primary)]">Badges</h2>
              <span className="text-xs text-[var(--text-secondary)]">
                {evaluatedBadges.filter((b) => b.unlocked).length}/{evaluatedBadges.length}
              </span>
            </div>

            {BADGE_GROUPS.map((group) => {
              const items = evaluatedBadges.filter((b) => b.def.group === group);
              return (
                <div key={group} className="space-y-2.5">
                  <h3 className="text-[11px] font-medium uppercase tracking-wider text-white/40">
                    {group}
                  </h3>
                  <div className="grid grid-cols-3 gap-2.5">
                    {items.map((item, idx) => {
                      const style = RARITY_STYLE[item.def.rarity];
                      const isUnseen = item.unlocked && item.record && !item.record.seen;
                      const ringR = 23;
                      const ringC = 2 * Math.PI * ringR;

                      return (
                        <motion.button
                          key={item.def.id}
                          type="button"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 28,
                            delay: idx * 0.03,
                          }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => {
                            setSelectedBadgeId(item.def.id);
                            if (item.unlocked) markBadgeSeen(item.def.id);
                          }}
                          className={`relative flex flex-col items-center rounded-2xl border px-2 py-3 text-center transition ${
                            item.unlocked
                              ? 'border-white/15 bg-white/[0.04]'
                              : 'border-white/[0.05] bg-white/[0.015] opacity-45'
                          }`}
                        >
                          {isUnseen && (
                            <span
                              aria-label="New badge"
                              className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#4C8DFF]"
                              style={{ boxShadow: '0 0 6px rgba(76,141,255,0.9)' }}
                            />
                          )}

                          <div className="relative mb-2 flex h-12 w-12 items-center justify-center">
                            {!item.unlocked && (
                              <svg
                                viewBox="0 0 52 52"
                                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                              >
                                <circle
                                  cx="26"
                                  cy="26"
                                  r={ringR}
                                  fill="none"
                                  stroke="rgba(255,255,255,0.08)"
                                  strokeWidth="2"
                                />
                                <circle
                                  cx="26"
                                  cy="26"
                                  r={ringR}
                                  fill="none"
                                  stroke={style.color}
                                  strokeOpacity={0.55}
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeDasharray={ringC}
                                  strokeDashoffset={ringC - item.ratio * ringC}
                                />
                              </svg>
                            )}
                            <BadgeEmblem
                              emblemKey={item.def.emblemKey}
                              rarity={item.def.rarity}
                              unlocked={item.unlocked}
                              size={24}
                            />
                          </div>

                          <p className="w-full truncate text-[11px] font-medium text-[var(--text-primary)]">
                            {item.def.name}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[var(--text-secondary)] tabular-nums">
                            {item.unlocked
                              ? style.label
                              : `${item.current}/${item.target}${item.def.unit ? ` ${item.def.unit}` : ''}`}
                          </p>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {subTab === 'appearance' && <AppearanceSection />}
      {subTab === 'settings' && <SettingsScreen />}

      <BadgeDetailSheet
        badge={selectedBadge}
        pinnedCount={pinnedBadges.length}
        onClose={() => setSelectedBadgeId(null)}
        onTogglePin={toggleBadgePin}
      />

      {/* Edit Profile & Avatar Modal */}
      <Modal
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        title="Edit Profile"
        subtitle="Avatar, display name, and bio"
      >
        <div className="space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Avatar</span>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <Camera size={13} strokeWidth={1.5} />
                <span>Upload photo</span>
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              {ORB_PRESETS.map((bg, idx) => {
                const selected = meta.avatarType === 'orb' && meta.avatarOrbId === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Gradient orb ${idx + 1}`}
                    onClick={() =>
                      updateProfileMeta({ avatarType: 'orb', avatarOrbId: idx })
                    }
                    className={`h-10 w-10 rounded-full border transition ${
                      selected ? 'scale-110 border-white' : 'border-white/15 opacity-75'
                    }`}
                    style={{ background: bg }}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="prof-name" className="mb-1 block text-xs text-[var(--text-secondary)]">
              Display name
            </label>
            <input
              id="prof-name"
              type="text"
              maxLength={28}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              className="w-full border-b border-white/15 bg-transparent pb-2 text-lg font-light text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-bio" className="mb-1 block text-xs text-[var(--text-secondary)]">
              One-line bio
            </label>
            <input
              id="prof-bio"
              type="text"
              maxLength={80}
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value)}
              className="w-full border-b border-white/15 bg-transparent pb-2 text-sm text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              updateProfileMeta({
                displayName: draftName.trim() || 'Player',
                bio: draftBio.trim(),
              });
              setEditProfileOpen(false);
            }}
            className="primary-pill-btn w-full py-3"
          >
            Save profile
          </button>
        </div>
      </Modal>

      {/* Archetype Override Modal */}
      <Modal
        open={archetypeModalOpen}
        onClose={() => setArchetypeModalOpen(false)}
        title="Archetype"
        subtitle="Auto-derived from your top categories, or override manually"
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              updateProfileMeta({ archetypeOverride: null });
              setArchetypeModalOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm ${
              !meta.archetypeOverride
                ? 'border-white/35 bg-white/10 text-[var(--text-primary)]'
                : 'border-white/[0.08] text-[var(--text-secondary)]'
            }`}
          >
            <span>Auto-detect</span>
            <span className="text-xs opacity-60">Recommended</span>
          </button>

          {Object.values(ARCHETYPE_CATALOG).map((item) => {
            const active = meta.archetypeOverride === item.title;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => {
                  updateProfileMeta({ archetypeOverride: item.title });
                  setArchetypeModalOpen(false);
                }}
                className={`flex w-full flex-col rounded-2xl border px-4 py-2.5 text-left ${
                  active
                    ? 'border-white/35 bg-white/10 text-[var(--text-primary)]'
                    : 'border-white/[0.08] text-[var(--text-secondary)]'
                }`}
              >
                <span className="text-sm font-medium">{item.title}</span>
                <span className="text-[11px] opacity-65">{item.descriptor}</span>
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
