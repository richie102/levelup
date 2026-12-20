import type { Category, NotificationSettings, PersistedState, Task } from '../types/models';
import { toLocalDateKey } from './date';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: false,
  permissionAsked: false,
  eveningEnabled: true,
  eveningTime: '20:00',
  morningEnabled: false,
  morningTime: '08:00',
  quietHoursStart: '22:30',
  quietHoursEnd: '07:00',
  mutedCategoryIds: [],
};

export function createSeedState(): PersistedState {
  const now = new Date().toISOString();
  const todayKey = toLocalDateKey();

  const categories: Category[] = [
    { id: 'cat-fitness', name: 'Fitness', emoji: 'pulse', accent: 'emerald', order: 0, createdAt: now },
    { id: 'cat-sleep', name: 'Sleep', emoji: 'moon', accent: 'indigo', order: 1, createdAt: now },
    { id: 'cat-nutrition', name: 'Nutrition', emoji: 'droplet', accent: 'teal', order: 2, createdAt: now },
    { id: 'cat-studies', name: 'Studies', emoji: 'layers', accent: 'sky', order: 3, createdAt: now },
    { id: 'cat-extra', name: 'Extra', emoji: 'asterisk', accent: 'violet', order: 4, createdAt: now },
  ];

  const tasks: Task[] = [
    {
      id: 'task-workout',
      categoryId: 'cat-fitness',
      name: '30m Movement / Workout',
      xp: 20,
      schedule: { type: 'daily' },
      order: 0,
      createdAt: now,
    },
    {
      id: 'task-steps',
      categoryId: 'cat-fitness',
      name: 'Daily Steps',
      xp: 15,
      schedule: { type: 'daily' },
      target: { goal: 8000, unit: 'steps', step: 2000 },
      order: 1,
      createdAt: now,
    },
    {
      id: 'task-bedtime',
      categoryId: 'cat-sleep',
      name: 'Lights Out Before 11 PM',
      xp: 15,
      schedule: { type: 'daily' },
      order: 0,
      createdAt: now,
    },
    {
      id: 'task-water',
      categoryId: 'cat-nutrition',
      name: 'Hydration',
      xp: 10,
      schedule: { type: 'daily' },
      target: { goal: 2000, unit: 'ml', step: 250 },
      order: 0,
      createdAt: now,
    },
    {
      id: 'task-protein',
      categoryId: 'cat-nutrition',
      name: 'Whole Food Meals',
      xp: 15,
      schedule: { type: 'daily' },
      order: 1,
      createdAt: now,
    },
    {
      id: 'task-study',
      categoryId: 'cat-studies',
      name: 'Deep Study Session',
      xp: 25,
      schedule: { type: 'weekdays', days: [1, 2, 3, 4, 5] },
      target: { goal: 45, unit: 'min', step: 15 },
      order: 0,
      createdAt: now,
    },
    {
      id: 'task-read',
      categoryId: 'cat-extra',
      name: 'Read 15 Pages',
      xp: 10,
      schedule: { type: 'daily' },
      order: 0,
      createdAt: now,
    },
  ];

  return {
    version: 3,
    categories,
    tasks,
    completions: [],
    dayLogs: {},
    freezesUsed: {},
    bonusFreezesByWeek: {},
    restDays: [],
    quests: {},
    reviews: {},
    notificationSettings: { ...DEFAULT_NOTIFICATION_SETTINGS },
    lastBackupAt: null,
    badges: {},
    onboardingDone: false,
    settings: {
      streakThreshold: 70,
      themeAccent: 'sky',
      theme: {
        mode: 'dark',
        accentHex: '#4C8DFF',
        accentHue: 217,
        glassIntensity: 55,
        cornerStyle: 'round',
        fontChoice: 'geist',
        density: 'cozy',
        animationLevel: 'full',
      },
      profileMeta: {
        displayName: 'Player',
        bio: 'Building daily momentum',
        avatarType: 'orb',
        avatarOrbId: 0,
        archetypeOverride: null,
        memberSince: todayKey,
      },
    },
  };
}
