/** Number, money and date formatting that follows the active locale. */
import { DAYS_PER_YEAR, toDate } from '@engine/core/time';
import { getLocale } from '@/i18n';

const SUFFIX = [
  { v: 1e12, s: 'T' },
  { v: 1e9, s: 'B' },
  { v: 1e6, s: 'M' },
  { v: 1e3, s: 'K' },
];

export function compact(n: number, digits = 1): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  for (const { v, s } of SUFFIX) {
    if (abs >= v) return `${(n / v).toFixed(abs / v >= 100 ? 0 : digits)}${s}`;
  }
  if (abs < 10 && abs % 1 !== 0) return n.toFixed(abs < 1 ? 2 : 1);
  return Math.round(n).toString();
}

/** $25.4M, -$420K, +$1.2B when signed. */
export function money(n: number, opts: { signed?: boolean; exact?: boolean } = {}): string {
  if (!Number.isFinite(n)) return '—';
  const sign = n < 0 ? '-' : opts.signed && n > 0 ? '+' : '';
  const abs = Math.abs(n);
  let body: string;
  if (opts.exact) body = abs.toLocaleString(getLocale(), { maximumFractionDigits: abs < 100 ? 2 : 0 });
  else if (abs < 1000) body = abs.toFixed(abs < 100 ? 2 : 0);
  else body = compact(abs);
  return `${sign}$${body}`;
}

export const exactMoney = (n: number): string => money(n, { exact: true });

export function int(n: number): string {
  return Number.isFinite(n) ? Math.round(n).toLocaleString(getLocale()) : '—';
}

export function pct(n: number, digits = 1): string {
  return Number.isFinite(n) ? `${(n * 100).toFixed(digits)}%` : '—';
}

export function gameDate(startYear: number, day: number): string {
  const d = toDate(startYear, day);
  return new Date(Date.UTC(d.year, d.month - 1, d.day)).toLocaleDateString(getLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function monthLabel(year: number, month: number): string {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(getLocale(), { year: '2-digit', month: 'short', timeZone: 'UTC' });
}

export const years = (days: number): number => days / DAYS_PER_YEAR;

export function memSize(gb: number): string {
  if (gb >= 1) return `${gb % 1 ? gb.toFixed(1) : gb} GB`;
  const mb = gb * 1024;
  if (mb >= 1) return `${Math.round(mb)} MB`;
  return `${Math.round(mb * 1024)} KB`;
}

export function storageSize(gb: number): string {
  if (gb >= 1000) return `${gb / 1000} TB`;
  return memSize(gb);
}

export function clock(ghz: number): string {
  return ghz >= 1 ? `${ghz.toFixed(2)} GHz` : `${Math.round(ghz * 1000)} MHz`;
}
