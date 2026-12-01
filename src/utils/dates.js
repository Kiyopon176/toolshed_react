import { formatLocale } from './locale';

// Date helpers working with "YYYY-MM-DD" strings (local calendar days).

export function toISODate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const todayISO = () => toISODate(new Date());

export function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Number of calendar days from a to b (b - a). */
export function diffDays(a, b) {
  return Math.round((parseISODate(b) - parseISODate(a)) / 86400000);
}

/** Inclusive length of a rental period. */
export const inclusiveDays = (start, end) => diffDays(start, end) + 1;

export const isValidISODate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(parseISODate(s).getTime());

export function formatDate(iso) {
  if (!iso) return '—';
  return parseISODate(iso).toLocaleDateString(formatLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTimestamp(ms) {
  if (!ms) return '—';
  return new Date(ms).toLocaleDateString(formatLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}
