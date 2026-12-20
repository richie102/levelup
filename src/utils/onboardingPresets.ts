import type { AccentKey, Task } from '../types/models';

export interface GoalPreset {
  id: string;
  name: string;
  iconKey: string;
  accent: AccentKey;
  starterTasks: Omit<Task, 'id' | 'categoryId' | 'order' | 'createdAt'>[];
}

export const GOAL_PRESETS: GoalPreset[] = [
  {
    id: 'cat-fitness',
    name: 'Fitness',
    iconKey: 'pulse',
    accent: 'emerald',
    starterTasks: [
      { name: '30m Movement / Workout', xp: 20, schedule: { type: 'daily' } },
      {
        name: 'Daily Steps',
        xp: 15,
        schedule: { type: 'daily' },
        target: { goal: 8000, unit: 'steps', step: 2000 },
      },
    ],
  },
  {
    id: 'cat-sleep',
    name: 'Sleep',
    iconKey: 'moon',
    accent: 'indigo',
    starterTasks: [
      { name: 'Lights Out Before 11 PM', xp: 15, schedule: { type: 'daily' } },
      { name: 'No Screens 30m Before Bed', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-nutrition',
    name: 'Nutrition',
    iconKey: 'droplet',
    accent: 'teal',
    starterTasks: [
      {
        name: 'Hydration',
        xp: 10,
        schedule: { type: 'daily' },
        target: { goal: 2000, unit: 'ml', step: 250 },
      },
      { name: 'Whole Food Meals', xp: 15, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-studies',
    name: 'Studies',
    iconKey: 'layers',
    accent: 'sky',
    starterTasks: [
      {
        name: 'Deep Study Session',
        xp: 25,
        schedule: { type: 'daily' },
        target: { goal: 45, unit: 'min', step: 15 },
      },
      { name: 'Review Notes', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-reading',
    name: 'Reading',
    iconKey: 'layers',
    accent: 'violet',
    starterTasks: [
      { name: 'Read 20 Pages', xp: 15, schedule: { type: 'daily' } },
      { name: 'Capture 1 Highlight', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-mindfulness',
    name: 'Mindfulness',
    iconKey: 'heart',
    accent: 'rose',
    starterTasks: [
      {
        name: '10m Breathwork',
        xp: 15,
        schedule: { type: 'daily' },
        target: { goal: 10, unit: 'min', step: 5 },
      },
      { name: 'Evening Gratitude', xp: 10, schedule: { type: 'daily' } },
    ],
  },
  {
    id: 'cat-creative',
    name: 'Creative',
    iconKey: 'palette',
    accent: 'amber',
    starterTasks: [
      {
        name: '30m Creative Practice',
        xp: 20,
        schedule: { type: 'daily' },
        target: { goal: 30, unit: 'min', step: 15 },
      },
      { name: 'Draft or Sketch Idea', xp: 10, schedule: { type: 'daily' } },
    ],
  },
];
