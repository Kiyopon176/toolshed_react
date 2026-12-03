// Pure business rules for renting tools between neighbours.
// Kept free of React and Firebase so they are easy to reason about and test.
// Errors are i18n descriptors { key, params } that the UI translates.
//
// Rental lifecycle — a "double handshake": every hand-over is confirmed by BOTH sides.
//
//   requested ──owner approve──► approved ──owner "handed over"──► handover ──renter "received"──► active
//       │                           │                                                             │
//       ├─owner reject─► rejected   └─renter cancel─► cancelled                    renter "returned"
//       └─renter cancel─► cancelled                                                               ▼
//                                              returned ◄──owner "got it back" (+late fee)── returning
//
import { inclusiveDays, diffDays, todayISO, isValidISODate, formatDate } from './dates';
import { formatMoney } from './format';

export const LATE_FEE_MULTIPLIER = 1.5;
export const MAX_RENTAL_DAYS = 30;

export const STATUSES = ['requested', 'approved', 'handover', 'active', 'returning', 'returned', 'rejected', 'cancelled'];
/** Statuses that still hold the tool's dates and the project's money. */
export const OPEN_STATUSES = ['requested', 'approved', 'handover', 'active', 'returning'];
/** Phases shown in the UI (status + "overdue" derived from dates). */
export const PHASES = ['requested', 'approved', 'handover', 'active', 'overdue', 'returning', 'returned', 'rejected', 'cancelled'];

/** Allowed transitions: who may move a rental from one status to another. Mirrors firestore.rules. */
export const TRANSITIONS = {
  renter: {
    cancel: { from: ['requested', 'approved'], to: 'cancelled' },
    confirmReceipt: { from: ['handover'], to: 'active' },
    markReturned: { from: ['active'], to: 'returning' },
  },
  owner: {
    approve: { from: ['requested'], to: 'approved' },
    reject: { from: ['requested'], to: 'rejected' },
    handOver: { from: ['approved'], to: 'handover' },
    confirmReturn: { from: ['returning'], to: 'returned' },
  },
};

const normalizeStatus = (status) => (status === 'booked' ? 'active' : status); // legacy records

export const canDo = (role, action, rental) => TRANSITIONS[role][action].from.includes(normalizeStatus(rental.status));

/** Actions available to a side for a rental (in display order). */
export const actionsFor = (role, rental) => Object.keys(TRANSITIONS[role]).filter((a) => canDo(role, a, rental));

/** Long rentals are cheaper: 10% off from 3 days, 20% off from 7 days. */
export function discountFor(days) {
  if (days >= 7) return 20;
  if (days >= 3) return 10;
  return 0;
}

const round2 = (n) => Math.round(n * 100) / 100;
const msg = (key, params) => ({ key, params });

/** Does this rental count against the project budget? Rejected/cancelled ones are refunded. */
export const isCharged = (rental) => !['rejected', 'cancelled'].includes(rental.status);
export const chargedAmount = (rental) => (isCharged(rental) ? round2(rental.total + (rental.lateFee || 0)) : 0);
export const isOpen = (rental) => OPEN_STATUSES.includes(normalizeStatus(rental.status));

/** Money already committed to a project = sum of its charged rentals (derived, never stored). */
export const spentOnProject = (rentals, projectId) =>
  round2(rentals.filter((r) => r.projectId === projectId).reduce((sum, r) => sum + chargedAmount(r), 0));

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
 * @param {{tool, project, startDate, endDate, bookings, userId?, today?}} input
 */
export function validateRental({ tool, project, startDate, endDate, bookings = [], userId, today = todayISO() }) {
  const errors = {};
  const warnings = [];

  if (userId && tool?.ownerId === userId) errors.projectId = msg('validation.ownTool');
  else if (!project) errors.projectId = msg('validation.chooseProject');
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

/** Phase shown in the UI: the status, plus "overdue" when the tool is still out after the end date. */
export function rentalPhase(rental, today = todayISO()) {
  const status = normalizeStatus(rental.status);
  if (status === 'active' && today > rental.endDate) return 'overdue';
  return status;
}

/** Late fee: 1.5× daily price for every day after the end date (counted to the day the renter returned it). */
export function lateFeeFor(rental, returnDate = todayISO()) {
  const late = diffDays(rental.endDate, returnDate);
  return late > 0 ? round2(late * rental.pricePerDay * LATE_FEE_MULTIPLIER) : 0;
}

/** Steps of the double handshake, for the progress indicator. */
export const HANDSHAKE_STEPS = ['requested', 'approved', 'handover', 'active', 'returning', 'returned'];

export function handshakeIndex(rental) {
  const status = normalizeStatus(rental.status);
  return HANDSHAKE_STEPS.indexOf(status);
}
