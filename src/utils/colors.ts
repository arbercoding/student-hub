import type { AccentColor } from '../types';

export const ACCENT_COLORS: Record<
  AccentColor,
  { label: string; bg: string; text: string; dot: string; border: string; softBg: string }
> = {
  teal: {
    label: 'Teal',
    bg: 'bg-teal-600 dark:bg-teal-400',
    text: 'text-teal-700 dark:text-teal-300',
    dot: 'bg-teal-600 dark:bg-teal-400',
    border: 'border-teal-200 dark:border-teal-800/70',
    softBg: 'bg-teal-50 dark:bg-teal-950/50',
  },
  blue: {
    label: 'Blue',
    bg: 'bg-blue-600 dark:bg-blue-400',
    text: 'text-blue-700 dark:text-blue-300',
    dot: 'bg-blue-600 dark:bg-blue-400',
    border: 'border-blue-200 dark:border-blue-800/70',
    softBg: 'bg-blue-50 dark:bg-blue-950/50',
  },
  amber: {
    label: 'Amber',
    bg: 'bg-amber-600 dark:bg-amber-400',
    text: 'text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-600 dark:bg-amber-400',
    border: 'border-amber-200 dark:border-amber-800/70',
    softBg: 'bg-amber-50 dark:bg-amber-950/50',
  },
  rose: {
    label: 'Rose',
    bg: 'bg-rose-600 dark:bg-rose-400',
    text: 'text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-600 dark:bg-rose-400',
    border: 'border-rose-200 dark:border-rose-800/70',
    softBg: 'bg-rose-50 dark:bg-rose-950/50',
  },
  emerald: {
    label: 'Emerald',
    bg: 'bg-emerald-600 dark:bg-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-800/70',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/50',
  },
  slate: {
    label: 'Slate',
    bg: 'bg-slate-600 dark:bg-slate-400',
    text: 'text-slate-700 dark:text-slate-300',
    dot: 'bg-slate-600 dark:bg-slate-400',
    border: 'border-slate-200 dark:border-slate-700',
    softBg: 'bg-slate-100 dark:bg-slate-800/60',
  },
};

export const ACCENT_COLOR_LIST: AccentColor[] = ['teal', 'blue', 'amber', 'rose', 'emerald', 'slate'];
