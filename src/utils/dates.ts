import type { DayOfWeek } from '../types';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const FULL_DAY_NAMES: Record<DayOfWeek, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

/**
 * Formats a Date object as local YYYY-MM-DD without UTC drift.
 */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD string as a local midnight Date.
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

/**
 * Combines YYYY-MM-DD and optional HH:MM into a local Date.
 */
export function parseLocalDateTime(dateStr: string, timeStr?: string): Date {
  const base = parseLocalDate(dateStr);
  if (timeStr && /^\d{1,2}:\d{2}$/.test(timeStr)) {
    const [hh, mm] = timeStr.split(':').map(Number);
    base.setHours(hh, mm, 0, 0);
  } else {
    base.setHours(23, 59, 59, 0);
  }
  return base;
}

export function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export function formatShortDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getCountdownInfo(
  dateStr: string,
  timeStr?: string,
  now: Date = new Date(),
): {
  label: string;
  daysLeft: number;
  isPast: boolean;
  isToday: boolean;
  isSoon: boolean;
} {
  const targetDay = parseLocalDate(dateStr);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 86_400_000;
  const daysLeft = Math.round((targetDay.getTime() - today.getTime()) / msPerDay);

  if (daysLeft < 0) {
    const ago = Math.abs(daysLeft);
    return {
      label: ago === 1 ? 'Yesterday' : `${ago}d ago`,
      daysLeft,
      isPast: true,
      isToday: false,
      isSoon: false,
    };
  }

  if (daysLeft === 0) {
    if (timeStr) {
      const targetDt = parseLocalDateTime(dateStr, timeStr);
      const diffHours = (targetDt.getTime() - now.getTime()) / 3_600_000;
      if (diffHours < 0) {
        return { label: 'Earlier today', daysLeft: 0, isPast: true, isToday: true, isSoon: false };
      }
      if (diffHours < 1) {
        const mins = Math.max(1, Math.round(diffHours * 60));
        return { label: `In ${mins}m`, daysLeft: 0, isPast: false, isToday: true, isSoon: true };
      }
      return {
        label: `Today, ${Math.ceil(diffHours)}h left`,
        daysLeft: 0,
        isPast: false,
        isToday: true,
        isSoon: true,
      };
    }
    return { label: 'Today', daysLeft: 0, isPast: false, isToday: true, isSoon: true };
  }

  if (daysLeft === 1) {
    return { label: 'Tomorrow', daysLeft: 1, isPast: false, isToday: false, isSoon: true };
  }

  if (daysLeft <= 7) {
    return { label: `In ${daysLeft} days`, daysLeft, isPast: false, isToday: false, isSoon: true };
  }

  return { label: `In ${daysLeft}d`, daysLeft, isPast: false, isToday: false, isSoon: false };
}

export function getTodayDayOfWeek(now: Date = new Date()): DayOfWeek | null {
  const map: Record<number, DayOfWeek | null> = {
    0: null, // Sunday
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
  };
  return map[now.getDay()] ?? null;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/**
 * Generates a Monday-first calendar grid (42 cells = 6 weeks) for a given year/month.
 */
export function buildMonthGrid(year: number, monthIndex: number): Array<{ date: Date; key: string; inMonth: boolean }> {
  const first = new Date(year, monthIndex, 1);
  // Convert JS Sun=0..Sat=6 to Mon=0..Sun=6
  const startOffset = (first.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - startOffset);

  const cells: Array<{ date: Date; key: string; inMonth: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      date: d,
      key: toDateKey(d),
      inMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}
