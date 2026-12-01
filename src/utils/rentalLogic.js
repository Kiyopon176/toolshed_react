// Pure business rules for renting tools for a project.
// Kept free of React and Firebase so they are easy to reason about and test.
import { inclusiveDays, diffDays, todayISO, isValidISODate } from './dates';

export const LATE_FEE_MULTIPLIER = 1.5;
export const MAX_RENTAL_DAYS = 30;

/** Long rentals are cheaper: 10% off from 3 days, 20% off from 7 days. */
export function discountFor(days) {
  if (days >= 7) return 20;
  if (days >= 3) return 10;
  return 0;
}

const round2 = (n) => Math.round(n * 100) / 100;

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
 * Validates a rental request. Returns { errors: {field: message}, warnings: string[], quote }.
 * @param {{tool, project, startDate, endDate, bookings, today?}} input
 */
export function validateRental({ tool, project, startDate, endDate, bookings = [], today = todayISO() }) {
  const errors = {};
  const warnings = [];

  if (!project) errors.projectId = 'Choose the project this tool is for.';
  else if (project.status === 'completed') errors.projectId = 'This project is completed — reopen it to rent tools.';

  if (!isValidISODate(startDate)) errors.startDate = 'Pick a start date.';
  else if (startDate < today) errors.startDate = 'Start date cannot be in the past.';

  if (!isValidISODate(endDate)) errors.endDate = 'Pick a return date.';
  else if (isValidISODate(startDate) && endDate < startDate) errors.endDate = 'Return date must be after the start date.';

  const quote = quoteRental(tool, startDate, endDate);
  if (quote) {
    if (quote.days < (tool.minRentalDays || 1)) errors.endDate = `Minimum rental for this tool is ${tool.minRentalDays} days.`;
    if (quote.days > MAX_RENTAL_DAYS) errors.endDate = `Maximum rental period is ${MAX_RENTAL_DAYS} days.`;

    const clash = bookings.find((b) => b.active && rangesOverlap(startDate, endDate, b.startDate, b.endDate));
    if (clash) errors.startDate = `Already booked by a neighbour from ${clash.startDate} to ${clash.endDate}.`;

    if (project) {
      const remaining = project.budget - (project.spent || 0);
      if (quote.total > remaining) {
        errors.budget = `Exceeds the project budget: $${quote.total.toFixed(2)} needed, $${Math.max(0, remaining).toFixed(2)} left.`;
      }
      if (project.startDate && project.endDate && (startDate < project.startDate || endDate > project.endDate)) {
        warnings.push('The rental dates fall outside the project timeline.');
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

export const PHASE_LABELS = {
  upcoming: 'Upcoming',
  active: 'Active',
  overdue: 'Overdue',
  returned: 'Returned',
  cancelled: 'Cancelled',
};

/** Late fee when returning after the end date: 1.5× daily price per extra day. */
export function lateFeeFor(rental, returnDate = todayISO()) {
  const late = diffDays(rental.endDate, returnDate);
  return late > 0 ? round2(late * rental.pricePerDay * LATE_FEE_MULTIPLIER) : 0;
}

export const canCancel = (rental, today = todayISO()) => rentalPhase(rental, today) === 'upcoming';
export const canReturn = (rental, today = todayISO()) => ['active', 'overdue'].includes(rentalPhase(rental, today));
