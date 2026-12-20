import type { AccentKey } from '../types/models';

export interface AccentPalette {
  key: AccentKey;
  label: string;
  hex: string;
  softHex: string;
  textClass: string;
  bgSoftClass: string;
  borderClass: string;
  badgeClass: string;
  ringClass: string;
  barClass: string;
}

export const ACCENT_PALETTE: Record<AccentKey, AccentPalette> = {
  emerald: {
    key: 'emerald',
    label: 'Emerald',
    hex: '#34d399',
    softHex: 'rgba(52, 211, 153, 0.16)',
    textClass: 'text-emerald-300',
    bgSoftClass: 'bg-emerald-500/12',
    borderClass: 'border-emerald-400/25',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    ringClass: 'ring-emerald-400/40',
    barClass: 'bg-emerald-400',
  },
  sky: {
    key: 'sky',
    label: 'Sky',
    hex: '#38bdf8',
    softHex: 'rgba(56, 189, 248, 0.16)',
    textClass: 'text-sky-300',
    bgSoftClass: 'bg-sky-500/12',
    borderClass: 'border-sky-400/25',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
    ringClass: 'ring-sky-400/40',
    barClass: 'bg-sky-400',
  },
  violet: {
    key: 'violet',
    label: 'Violet',
    hex: '#a78bfa',
    softHex: 'rgba(167, 139, 250, 0.16)',
    textClass: 'text-violet-300',
    bgSoftClass: 'bg-violet-500/12',
    borderClass: 'border-violet-400/25',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-400/25',
    ringClass: 'ring-violet-400/40',
    barClass: 'bg-violet-400',
  },
  amber: {
    key: 'amber',
    label: 'Amber',
    hex: '#fbbf24',
    softHex: 'rgba(251, 191, 36, 0.16)',
    textClass: 'text-amber-300',
    bgSoftClass: 'bg-amber-500/12',
    borderClass: 'border-amber-400/25',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    ringClass: 'ring-amber-400/40',
    barClass: 'bg-amber-400',
  },
  rose: {
    key: 'rose',
    label: 'Rose',
    hex: '#fb7185',
    softHex: 'rgba(251, 113, 133, 0.16)',
    textClass: 'text-rose-300',
    bgSoftClass: 'bg-rose-500/12',
    borderClass: 'border-rose-400/25',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
    ringClass: 'ring-rose-400/40',
    barClass: 'bg-rose-400',
  },
  teal: {
    key: 'teal',
    label: 'Teal',
    hex: '#2dd4bf',
    softHex: 'rgba(45, 212, 191, 0.16)',
    textClass: 'text-teal-300',
    bgSoftClass: 'bg-teal-500/12',
    borderClass: 'border-teal-400/25',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-400/25',
    ringClass: 'ring-teal-400/40',
    barClass: 'bg-teal-400',
  },
  indigo: {
    key: 'indigo',
    label: 'Indigo',
    hex: '#818cf8',
    softHex: 'rgba(129, 140, 248, 0.16)',
    textClass: 'text-indigo-300',
    bgSoftClass: 'bg-indigo-500/12',
    borderClass: 'border-indigo-400/25',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/25',
    ringClass: 'ring-indigo-400/40',
    barClass: 'bg-indigo-400',
  },
};

export const ACCENT_LIST = Object.values(ACCENT_PALETTE);

export function getAccent(key: AccentKey | undefined): AccentPalette {
  return ACCENT_PALETTE[key ?? 'sky'] ?? ACCENT_PALETTE.sky;
}
