/**
 * Game time is an integer day counter from 1 January of the start year. A simplified 360-day
 * calendar (12 × 30) keeps monthly accounting exact and speed-independent.
 */
export const DAYS_PER_MONTH = 30;
export const MONTHS_PER_YEAR = 12;
export const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;

export interface GameDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..30
}

export function toDate(startYear: number, dayIndex: number): GameDate {
  const year = startYear + Math.floor(dayIndex / DAYS_PER_YEAR);
  const inYear = dayIndex % DAYS_PER_YEAR;
  return { year, month: Math.floor(inYear / DAYS_PER_MONTH) + 1, day: (inYear % DAYS_PER_MONTH) + 1 };
}

/** Fractional year, e.g. 2005.5 in mid-2005. */
export const yearFrac = (startYear: number, dayIndex: number): number => startYear + dayIndex / DAYS_PER_YEAR;

export const isMonthStart = (dayIndex: number): boolean => dayIndex % DAYS_PER_MONTH === 0;
export const isYearStart = (dayIndex: number): boolean => dayIndex % DAYS_PER_YEAR === 0;
export const formatDate = (d: GameDate): string =>
  `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;

/** Selectable simulation speeds in game days per real second. 0 = paused. */
export const SPEEDS = [0, 1, 2, 5, 10, 25, 50] as const;
export type Speed = (typeof SPEEDS)[number];
