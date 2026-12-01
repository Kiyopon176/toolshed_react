import { formatLocale } from './locale';

export const formatMoney = (n) => {
  const value = Number(n || 0);
  return `$${value.toLocaleString(formatLocale(), {
    minimumFractionDigits: value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

export const initialsOf = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';
