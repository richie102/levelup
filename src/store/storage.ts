import type {
  AccentKey,
  BadgeRecord,
  NotificationSettings,
  PersistedState,
  ThemeConfig,
  UserProfileMeta,
  Weekday,
} from '../types/models';
import { toLocalDateKey } from '../utils/date';
import { createSeedState, DEFAULT_NOTIFICATION_SETTINGS } from '../utils/seed';

const STORAGE_KEY = 'levelup_app_state_v1';
export const CURRENT_DATA_VERSION = 3;

const VALID_ACCENTS = new Set<AccentKey>([
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
  'teal',
  'indigo',
]);

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  mode: 'dark',
  accentHex: '#4C8DFF',
  accentHue: 217,
  glassIntensity: 55,
  cornerStyle: 'round',
  fontChoice: 'geist',
  density: 'cozy',
  animationLevel: 'full',
};

export function createDefaultProfileMeta(): UserProfileMeta {
  return {
    displayName: 'Player',
    bio: 'Building daily momentum',
    avatarType: 'orb',
    avatarOrbId: 0,
    archetypeOverride: null,
    memberSince: toLocalDateKey(),
  };
}

export function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      savePersistedState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    const validated = migrateAndValidateBackup(parsed);
    if (!validated.ok) {
      const seed = createSeedState();
      savePersistedState(seed);
      return seed;
    }
    return validated.state;
  } catch {
    return createSeedState();
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetPersistedState(): PersistedState {
  const seed = createSeedState();
  savePersistedState(seed);
  return seed;
}

/**
 * Migrates v1+ backups to CURRENT_DATA_VERSION and validates schema strictly.
 */
export function migrateAndValidateBackup(
  input: unknown
): { ok: true; state: PersistedState; sourceVersion: number } | { ok: false; error: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Invalid JSON root object.' };
  }

  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.categories) || !Array.isArray(obj.tasks) || !Array.isArray(obj.completions)) {
    return { ok: false, error: 'Missing required categories, tasks, or completions arrays.' };
  }

  const sourceVersion = typeof obj.version === 'number' ? obj.version : 1;

  const dayLogs =
    obj.dayLogs && typeof obj.dayLogs === 'object' && !Array.isArray(obj.dayLogs)
      ? (obj.dayLogs as PersistedState['dayLogs'])
      : {};

  const rawSettings =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Record<string, unknown>)
      : {};

  const threshold =
    typeof rawSettings.streakThreshold === 'number' &&
    rawSettings.streakThreshold >= 1 &&
    rawSettings.streakThreshold <= 100
      ? Math.round(rawSettings.streakThreshold)
      : 70;

  const themeAccent: AccentKey =
    typeof rawSettings.themeAccent === 'string' &&
    VALID_ACCENTS.has(rawSettings.themeAccent as AccentKey)
      ? (rawSettings.themeAccent as AccentKey)
      : 'sky';

  const rawTheme =
    rawSettings.theme && typeof rawSettings.theme === 'object'
      ? (rawSettings.theme as Partial<ThemeConfig>)
      : {};

  const theme: ThemeConfig = {
    mode:
      rawTheme.mode === 'dark' || rawTheme.mode === 'amoled' || rawTheme.mode === 'light'
        ? rawTheme.mode
        : 'dark',
    accentHex: typeof rawTheme.accentHex === 'string' ? rawTheme.accentHex : DEFAULT_THEME_CONFIG.accentHex,
    accentHue: typeof rawTheme.accentHue === 'number' ? rawTheme.accentHue : DEFAULT_THEME_CONFIG.accentHue,
    glassIntensity:
      typeof rawTheme.glassIntensity === 'number'
        ? Math.min(100, Math.max(0, rawTheme.glassIntensity))
        : DEFAULT_THEME_CONFIG.glassIntensity,
    cornerStyle:
      rawTheme.cornerStyle === 'sharp' || rawTheme.cornerStyle === 'soft' || rawTheme.cornerStyle === 'round'
        ? rawTheme.cornerStyle
        : 'round',
    fontChoice:
      rawTheme.fontChoice === 'geist' || rawTheme.fontChoice === 'grotesk' || rawTheme.fontChoice === 'serif'
        ? rawTheme.fontChoice
        : 'geist',
    density: rawTheme.density === 'cozy' || rawTheme.density === 'compact' ? rawTheme.density : 'cozy',
    animationLevel:
      rawTheme.animationLevel === 'full' ||
      rawTheme.animationLevel === 'reduced' ||
      rawTheme.animationLevel === 'off'
        ? rawTheme.animationLevel
        : 'full',
  };

  const rawProfile =
    rawSettings.profileMeta && typeof rawSettings.profileMeta === 'object'
      ? (rawSettings.profileMeta as Partial<UserProfileMeta>)
      : {};

  const defaults = createDefaultProfileMeta();
  const profileMeta: UserProfileMeta = {
    displayName:
      typeof rawProfile.displayName === 'string' && rawProfile.displayName.trim()
        ? rawProfile.displayName
        : defaults.displayName,
    bio: typeof rawProfile.bio === 'string' ? rawProfile.bio : defaults.bio,
    avatarType: rawProfile.avatarType === 'photo' ? 'photo' : 'orb',
    avatarOrbId: typeof rawProfile.avatarOrbId === 'number' ? rawProfile.avatarOrbId : 0,
    avatarPhotoDataUrl:
      typeof rawProfile.avatarPhotoDataUrl === 'string' ? rawProfile.avatarPhotoDataUrl : undefined,
    archetypeOverride:
      typeof rawProfile.archetypeOverride === 'string' ? rawProfile.archetypeOverride : null,
    memberSince:
      typeof rawProfile.memberSince === 'string' ? rawProfile.memberSince : defaults.memberSince,
  };

  const freezesUsed =
    obj.freezesUsed && typeof obj.freezesUsed === 'object' && !Array.isArray(obj.freezesUsed)
      ? (obj.freezesUsed as Record<string, boolean>)
      : {};

  const bonusFreezesByWeek =
    obj.bonusFreezesByWeek &&
    typeof obj.bonusFreezesByWeek === 'object' &&
    !Array.isArray(obj.bonusFreezesByWeek)
      ? (obj.bonusFreezesByWeek as Record<string, number>)
      : {};

  const restDays: Weekday[] = Array.isArray(obj.restDays)
    ? (obj.restDays.filter((d): d is Weekday => typeof d === 'number' && d >= 0 && d <= 6))
    : [];

  const quests =
    obj.quests && typeof obj.quests === 'object' && !Array.isArray(obj.quests)
      ? (obj.quests as PersistedState['quests'])
      : {};

  const reviews =
    obj.reviews && typeof obj.reviews === 'object' && !Array.isArray(obj.reviews)
      ? (obj.reviews as PersistedState['reviews'])
      : {};

  const rawNotif =
    obj.notificationSettings && typeof obj.notificationSettings === 'object'
      ? (obj.notificationSettings as Partial<NotificationSettings>)
      : {};

  const notificationSettings: NotificationSettings = {
    enabled: Boolean(rawNotif.enabled),
    permissionAsked: Boolean(rawNotif.permissionAsked),
    eveningEnabled:
      typeof rawNotif.eveningEnabled === 'boolean'
        ? rawNotif.eveningEnabled
        : DEFAULT_NOTIFICATION_SETTINGS.eveningEnabled,
    eveningTime:
      typeof rawNotif.eveningTime === 'string'
        ? rawNotif.eveningTime
        : DEFAULT_NOTIFICATION_SETTINGS.eveningTime,
    morningEnabled: Boolean(rawNotif.morningEnabled),
    morningTime:
      typeof rawNotif.morningTime === 'string'
        ? rawNotif.morningTime
        : DEFAULT_NOTIFICATION_SETTINGS.morningTime,
    quietHoursStart:
      typeof rawNotif.quietHoursStart === 'string'
        ? rawNotif.quietHoursStart
        : DEFAULT_NOTIFICATION_SETTINGS.quietHoursStart,
    quietHoursEnd:
      typeof rawNotif.quietHoursEnd === 'string'
        ? rawNotif.quietHoursEnd
        : DEFAULT_NOTIFICATION_SETTINGS.quietHoursEnd,
    mutedCategoryIds: Array.isArray(rawNotif.mutedCategoryIds)
      ? rawNotif.mutedCategoryIds.filter((x): x is string => typeof x === 'string')
      : [],
  };

  const lastBackupAt = typeof obj.lastBackupAt === 'string' ? obj.lastBackupAt : null;

  const rawBadges =
    obj.badges && typeof obj.badges === 'object' && !Array.isArray(obj.badges)
      ? (obj.badges as Record<string, Partial<BadgeRecord>>)
      : {};
  const badges: Record<string, BadgeRecord> = {};
  for (const [id, rec] of Object.entries(rawBadges)) {
    if (rec && typeof rec.unlockedAt === 'string') {
      badges[id] = {
        unlockedAt: rec.unlockedAt,
        pinned: Boolean(rec.pinned),
        seen: rec.seen !== undefined ? Boolean(rec.seen) : true,
      };
    }
  }

  // Older v1/v2 backups already belong to existing users, so default onboardingDone to true on migration
  const onboardingDone =
    typeof obj.onboardingDone === 'boolean' ? obj.onboardingDone : true;

  return {
    ok: true,
    sourceVersion,
    state: {
      version: CURRENT_DATA_VERSION,
      categories: obj.categories as PersistedState['categories'],
      tasks: obj.tasks as PersistedState['tasks'],
      completions: obj.completions as PersistedState['completions'],
      dayLogs,
      freezesUsed,
      bonusFreezesByWeek,
      restDays,
      quests,
      reviews,
      notificationSettings,
      lastBackupAt,
      badges,
      onboardingDone,
      settings: {
        streakThreshold: threshold,
        themeAccent,
        theme,
        profileMeta,
      },
    },
  };
}

export const validatePersistedState = migrateAndValidateBackup;
