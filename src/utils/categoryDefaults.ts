import type { AccentKey } from '../types/models';

const ACCENT_CYCLE: AccentKey[] = [
  'emerald',
  'sky',
  'violet',
  'rose',
  'amber',
  'teal',
  'indigo',
];

const KEYWORD_ICON_RULES: { keywords: string[]; icon: string }[] = [
  { keywords: ['fit', 'gym', 'run', 'walk', 'workout', 'sport', 'cardio', 'lift'], icon: 'pulse' },
  { keywords: ['sleep', 'rest', 'nap', 'night', 'bed'], icon: 'moon' },
  { keywords: ['water', 'nutri', 'food', 'meal', 'diet', 'eat', 'cook', 'hydrat'], icon: 'droplet' },
  { keywords: ['study', 'read', 'book', 'learn', 'school', 'course', 'exam'], icon: 'layers' },
  { keywords: ['code', 'dev', 'tech', 'build', 'app', 'work', 'project'], icon: 'code' },
  { keywords: ['music', 'guitar', 'piano', 'song', 'audio'], icon: 'music' },
  { keywords: ['art', 'draw', 'design', 'paint', 'photo', 'create'], icon: 'palette' },
  { keywords: ['mind', 'meditat', 'yoga', 'calm', 'journal', 'health', 'love'], icon: 'heart' },
  { keywords: ['coffee', 'morning', 'routine', 'wake'], icon: 'coffee' },
  { keywords: ['time', 'focus', 'deep', 'pomodoro'], icon: 'clock' },
  { keywords: ['energy', 'habit', 'fast', 'power'], icon: 'bolt' },
];

export const CATEGORY_ACCENT_HEX: Record<AccentKey, string> = {
  emerald: '#3DDC97',
  sky: '#4C8DFF',
  violet: '#9B8CFF',
  rose: '#FF5A4F',
  amber: '#F5B74C',
  teal: '#2DD4BF',
  indigo: '#818CF8',
};

export function autoPickCategoryMeta(
  name: string,
  existingCount: number
): { emoji: string; accent: AccentKey } {
  const lower = name.toLowerCase();
  const matched = KEYWORD_ICON_RULES.find((rule) =>
    rule.keywords.some((kw) => lower.includes(kw))
  );
  return {
    emoji: matched?.icon ?? 'target',
    accent: ACCENT_CYCLE[existingCount % ACCENT_CYCLE.length],
  };
}
