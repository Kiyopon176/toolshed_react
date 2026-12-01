// Pure business rules for renting tools for a project.
// Kept free of React and Firebase so they are easy to reason about and test.
// Errors are i18n descriptors { key, params } that the UI translates.
import { inclusiveDays, diffDays, todayISO, isValidISODate, formatDate } from './dates';
import { formatMoney } from './format';

export const LATE_FEE_MULTIPLIER = 1.5;
export const MAX_RENTAL_DAYS = 30;
export const PHASES = ['upcoming', 'active', 'overdue', 'returned', 'cancelled'];

/** Long rentals are cheaper: 10% off from 3 days, 20% off from 7 days. */
export function discountFor(days) {
  if (days >= 7) return 20;
  if (days >= 3) return 10;
  return 0;
}

const round2 = (n) => Math.round(n * 100) / 100;
const msg = (key, params) => ({ key, params });

/** Price quote for a rental period. */
export function quoteRental(tool, startDate, endDate) {
  if (!tool || !isValidISODate(startDate) || !isValidISODate(endDate) || endDate < startDate) return null;
  const days = inclusiveDays(startDate, endDate);
  const subtotal = round2(days * tool.pricePerDay);
  const discountPct = discountFor(days);
  const discount = round2((subtotal * discountPct) / 100);
  return { days, subtotal, discountPct, discount, total: round2(subtotal - discount), deposit: tool.deposit };
}

export const rangesOverlap = (aStart, aEnd, bStart, bEnd) => aStart <= bEnd && bStart <= aEnd;

/**
 * Validates a rental request. Returns { errors: {field: descriptor}, warnings: descriptor[], quote, isValid }.
 * @param {{tool, project, startDate, endDate, bookings, today?}} input
 */
export function validateRental({ tool, project, startDate, endDate, bookings = [], today = todayISO() }) {
  const errors = {};
  const warnings = [];

  if (!project) errors.projectId = msg('validation.chooseProject');
  else if (project.status === 'completed') errors.projectId = msg('validation.projectCompleted');

  if (!isValidISODate(startDate)) errors.startDate = msg('validation.pickStart');
  else if (startDate < today) errors.startDate = msg('validation.startPast');

  if (!isValidISODate(endDate)) errors.endDate = msg('validation.pickEnd');
  else if (isValidISODate(startDate) && endDate < startDate) errors.endDate = msg('validation.returnBeforeStart');

  const quote = quoteRental(tool, startDate, endDate);
  if (quote) {
    if (quote.days < (tool.minRentalDays || 1)) errors.endDate = msg('validation.minDays', { count: tool.minRentalDays });
    if (quote.days > MAX_RENTAL_DAYS) errors.endDate = msg('validation.maxDays', { count: MAX_RENTAL_DAYS });

    const clash = bookings.find((b) => b.active && rangesOverlap(startDate, endDate, b.startDate, b.endDate));
    if (clash) {
      errors.startDate = msg('validation.alreadyBooked', { from: formatDate(clash.startDate), to: formatDate(clash.endDate) });
    }

    if (project) {
      const remaining = project.budget - (project.spent || 0);
      if (quote.total > remaining) {
        errors.budget = msg('validation.overBudget', { needed: formatMoney(quote.total), left: formatMoney(Math.max(0, remaining)) });
      }
      if (project.startDate && project.endDate && (startDate < project.startDate || endDate > project.endDate)) {
        warnings.push(msg('validation.outsideTimeline'));
      }
    }
  }
  return { errors, warnings, quote, isValid: Object.keys(errors).length === 0 };
}

/** Derived lifecycle phase used for badges and actions. */
export function rentalPhase(rental, today = todayISO()) {
  if (rental.status === 'cancelled') return 'cancelled';
  if (rental.status === 'returned') return 'returned';
  if (today < rental.startDate) return 'upcoming';
  if (today > rental.endDate) return 'overdue';
  return 'active';
}

/** Late fee when returning after the end date: 1.5× daily price per extra day. */
export function lateFeeFor(rental, returnDate = todayISO()) {
  const late = diffDays(rental.endDate, returnDate);
  return late > 0 ? round2(late * rental.pricePerDay * LATE_FEE_MULTIPLIER) : 0;
}

export const canCancel = (rental, today = todayISO()) => rentalPhase(rental, today) === 'upcoming';
export const canReturn = (rental, today = todayISO()) => ['active', 'overdue'].includes(rentalPhase(rental, today));
