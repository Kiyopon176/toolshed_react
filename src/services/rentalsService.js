import { collection, doc, query, where, writeBatch, increment, getDocsFromServer, getDocFromServer } from 'firebase/firestore';
import { db } from './firebase';
import { readDocs, requireOnline } from './firestoreHelpers';
import { validateRental, lateFeeFor, canCancel, canReturn } from '../utils/rentalLogic';
import { todayISO } from '../utils/dates';
import { invalidateToolsCache, AppError } from './toolsService';

/**
 * Rentals API — the custom business operation connecting Tools (primary) and Projects (secondary).
 *
 * rentTool():   validates dates, availability (no overlap with other neighbours' bookings),
 *               minimum period and the project's remaining budget, then atomically:
 *                 1) creates rentals/{id} (private),
 *                 2) creates toolBookings/{id} (public calendar, dates only),
 *                 3) adds the cost to the project's `spent`.
 * returnTool(): closes the rental, frees the calendar, charges a late fee to the project if overdue.
 * cancelRental(): only before the start date; refunds the full cost to the project budget.
 */

const rentalsCol = collection(db, 'rentals');

const sortByCreated = (list) => [...list].sort((a, b) => b.createdAt - a.createdAt);

export async function listRentals(uid) {
  const { docs, fromCache } = await readDocs(query(rentalsCol, where('userId', '==', uid)));
  return { items: sortByCreated(docs), fromCache };
}

export async function listProjectRentals(uid, projectId) {
  const { docs, fromCache } = await readDocs(
    query(rentalsCol, where('userId', '==', uid), where('projectId', '==', projectId)),
  );
  return { items: sortByCreated(docs), fromCache };
}

/** Public availability for one tool (dates only). */
export async function getToolBookings(toolId) {
  const { docs, fromCache } = await readDocs(
    query(collection(db, 'toolBookings'), where('toolId', '==', toolId), where('active', '==', true)),
  );
  const today = todayISO();
  return {
    items: docs.filter((b) => b.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate)),
    fromCache,
  };
}

export async function rentTool({ user, tool, projectId, startDate, endDate }) {
  requireOnline();
  // Re-read fresh data from the server right before writing.
  const projectSnap = await getDocFromServer(doc(db, 'users', user.uid, 'projects', projectId));
  if (!projectSnap.exists()) throw new AppError('errors.projectMissing');
  const project = { id: projectSnap.id, ...projectSnap.data() };
  const bookingsSnap = await getDocsFromServer(
    query(collection(db, 'toolBookings'), where('toolId', '==', tool.id), where('active', '==', true)),
  );
  const bookings = bookingsSnap.docs.map((d) => d.data());

  const { errors, isValid, quote } = validateRental({ tool, project, startDate, endDate, bookings });
  if (!isValid) {
    const first = Object.values(errors)[0];
    const err = new AppError(first.key, first.params);
    err.fieldErrors = errors;
    throw err;
  }

  const rentalRef = doc(rentalsCol);
  const rental = {
    userId: user.uid,
    toolId: tool.id,
    toolName: tool.name,
    toolCategory: tool.category,
    toolImage: tool.image,
    ownerName: tool.ownerName,
    district: tool.district,
    projectId: project.id,
    projectTitle: project.title,
    startDate,
    endDate,
    days: quote.days,
    pricePerDay: tool.pricePerDay,
    discountPct: quote.discountPct,
    subtotal: quote.subtotal,
    total: quote.total,
    deposit: tool.deposit,
    lateFee: 0,
    status: 'booked',
    createdAt: Date.now(),
    returnedAt: null,
  };

  const batch = writeBatch(db);
  batch.set(rentalRef, rental);
  batch.set(doc(db, 'toolBookings', rentalRef.id), { toolId: tool.id, startDate, endDate, active: true });
  batch.update(projectSnap.ref, {
    spent: increment(quote.total),
    status: project.status === 'planned' ? 'in-progress' : project.status,
    updatedAt: Date.now(),
  });
  await batch.commit();
  invalidateToolsCache();
  return { id: rentalRef.id, ...rental };
}

export async function returnTool(uid, rental) {
  requireOnline();
  if (!canReturn(rental)) throw new AppError('errors.cannotReturn');
  const returnedOn = todayISO();
  const lateFee = lateFeeFor(rental, returnedOn);
  const batch = writeBatch(db);
  batch.update(doc(db, 'rentals', rental.id), { status: 'returned', lateFee, returnedAt: Date.now(), returnedOn });
  batch.update(doc(db, 'toolBookings', rental.id), { active: false });
  batch.update(doc(db, 'users', uid, 'projects', rental.projectId), {
    spent: increment(lateFee),
    updatedAt: Date.now(),
  });
  await batch.commit();
  return { ...rental, status: 'returned', lateFee, returnedAt: Date.now(), returnedOn };
}

export async function cancelRental(uid, rental) {
  requireOnline();
  if (!canCancel(rental)) throw new AppError('errors.cannotCancel');
  const batch = writeBatch(db);
  batch.update(doc(db, 'rentals', rental.id), { status: 'cancelled' });
  batch.update(doc(db, 'toolBookings', rental.id), { active: false });
  batch.update(doc(db, 'users', uid, 'projects', rental.projectId), {
    spent: increment(-rental.total),
    updatedAt: Date.now(),
  });
  await batch.commit();
  return { ...rental, status: 'cancelled' };
}
