export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat

export type AccentKey =
  | 'emerald'
  | 'sky'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'indigo';

export type TabId = 'today' | 'categories' | 'progress' | 'profile';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  accent: AccentKey;
  order: number;
  createdAt: string;
}

export interface TaskTarget {
  goal: number;
  unit: string;
  step: number;
}

export type RepeatSchedule =
  | { type: 'daily' }
  | { type: 'weekdays'; days: Weekday[] };

export interface Task {
  id: string;
  categoryId: string;
  name: string;
  xp: number;
  schedule: RepeatSchedule;
  target?: TaskTarget;
  reminderTime?: string;
  order: number;
  createdAt: string;
  archivedAt?: string;
}

export interface Completion {
  taskId: string;
  date: string; // local "YYYY-MM-DD"
  value: number; // 1 for binary tasks, numeric progress for target tasks
  completedAt?: string; // ISO timestamp when satisfied
}

export interface DayLog {
  date: string; // local "YYYY-MM-DD"
  reflection: string;
  updatedAt: string;
}

export type ThemeMode = 'dark' | 'amoled' | 'light';
export type CornerStyle = 'sharp' | 'soft' | 'round';
export type FontChoice = 'geist' | 'grotesk' | 'serif';
export type TileDensity = 'cozy' | 'compact';
export type AnimationLevel = 'full' | 'reduced' | 'off';

export interface ThemeConfig {
  mode: ThemeMode;
  accentHex: string;
  accentHue: number;
  glassIntensity: number; // 0-100
  cornerStyle: CornerStyle;
  fontChoice: FontChoice;
  density: TileDensity;
  animationLevel: AnimationLevel;
}

export interface UserProfileMeta {
  displayName: string;
  bio: string;
  avatarType: 'orb' | 'photo';
  avatarOrbId: number;
  avatarPhotoDataUrl?: string;
  archetypeOverride?: string | null;
  memberSince: string; // YYYY-MM-DD
}

export interface NotificationSettings {
  enabled: boolean;
  permissionAsked: boolean;
  eveningEnabled: boolean;
  eveningTime: string; // "20:00"
  morningEnabled: boolean;
  morningTime: string; // "08:00"
  quietHoursStart: string; // "22:30"
  quietHoursEnd: string; // "07:00"
  mutedCategoryIds: string[];
}

export type QuestDifficulty = 'easy' | 'medium' | 'hard';

export type QuestMetricType =
  | 'complete_count'
  | 'before_noon'
  | 'category_all'
  | 'category_any'
  | 'target_hit'
  | 'sleep_before_23'
  | 'daily_threshold';

export interface DailyQuest {
  id: string;
  title: string;
  difficulty: QuestDifficulty;
  xp: number;
  metricType: QuestMetricType;
  targetCount: number;
  categoryId?: string;
  taskId?: string;
  completedAt?: string;
}

export interface DailyQuestSet {
  date: string; // YYYY-MM-DD
  items: DailyQuest[];
  chestClaimed?: boolean;
  chestBonusXp?: number;
  chestGotFreeze?: boolean;
}

export interface WeeklyReview {
  weekKey: string; // Monday YYYY-MM-DD
  weekScorePct: number;
  deltaVsLastWeek: number;
  xpEarned: number;
  bestDay: { date: string; ratePct: number } | null;
  worstDay: { date: string; ratePct: number } | null;
  strongestCategoryId: string | null;
  weakestCategoryId: string | null;
  proudNote: string;
  suggestionApplied?: boolean;
  savedAt: string;
}

export interface Settings {
  streakThreshold: number; // 1-100 (%)
  themeAccent: AccentKey;
  themeMode?: 'dark' | 'light';
  theme: ThemeConfig;
  profileMeta: UserProfileMeta;
}

export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type BadgeGroup =
  | 'Streaks'
  | 'Levels'
  | 'Volume'
  | 'Categories'
  | 'Quests'
  | 'Consistency';

export interface BadgeRecord {
  unlockedAt: string;
  pinned?: boolean;
  seen?: boolean;
}

export interface PersistedState {
  version: number;
  categories: Category[];
  tasks: Task[];
  completions: Completion[];
  dayLogs: Record<string, DayLog>;
  freezesUsed: Record<string, boolean>;
  bonusFreezesByWeek: Record<string, number>;
  restDays: Weekday[];
  quests: Record<string, DailyQuestSet>;
  reviews: Record<string, WeeklyReview>;
  notificationSettings: NotificationSettings;
  lastBackupAt: string | null;
  badges: Record<string, BadgeRecord>;
  onboardingDone: boolean;
  settings: Settings;
}

export interface LevelProgress {
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export interface Profile extends LevelProgress {
  overallStreak: number;
  bestStreak: number;
}

export interface CategoryStats {
  categoryId: string;
  levelProgress: LevelProgress;
  streak: number;
}

export interface TodayTaskView {
  task: Task;
  completionValue: number;
  isCompleted: boolean;
  progressPct: number;
}

export interface DailySummaryData {
  date: string;
  completedTasks: Task[];
  missedTasks: Task[];
  totalScheduled: number;
  completionRate: number;
  xpEarned: number;
  overallStreak: number;
  streakQualified: boolean;
  reflection: string;
}

export interface FloatingXpEvent {
  id: string;
  xp: number;
  label: string;
  accent: AccentKey;
}

export interface LevelUpEvent {
  scope: 'global' | 'category';
  title: string;
  newLevel: number;
  accent: AccentKey;
  emoji?: string;
}
