import { collection, doc, query, where, writeBatch, getDocsFromServer, getDocFromServer } from 'firebase/firestore';
import { db } from './firebase';
import { readDocs, requireOnline } from './firestoreHelpers';
import { validateRental, lateFeeFor, canDo, spentOnProject, TRANSITIONS } from '../utils/rentalLogic';
import { todayISO } from '../utils/dates';
import { invalidateToolsCache, AppError } from './toolsService';

/**
 * Rentals API — the business operation connecting Tools (primary) and Projects (secondary).
 *
 * Double handshake: every hand-over of the tool is confirmed by both neighbours.
 *   renter: requestRental → (owner approves) → … → confirmReceipt → markReturned
 *   owner:  approve / reject → handOver → … → confirmReturn (+ late fee)
 *
 * Each step is an atomic writeBatch that updates the private rental and the public
 * availability calendar (toolBookings). firestore.rules validate every status transition
 * and who is allowed to make it, so the flow cannot be skipped from the browser console.
 *
 * The project budget is not stored as a counter: "spent" is derived from the renter's
 * rentals, so the owner can reject a request or charge a late fee without touching
 * the renter's private project.
 */

const rentalsCol = collection(db, 'rentals');
const sortByCreated = (list) => [...list].sort((a, b) => b.createdAt - a.createdAt);

/** Rentals where I am the renter. */
export async function listRentals(uid) {
  const { docs, fromCache } = await readDocs(query(rentalsCol, where('userId', '==', uid)));
  return { items: sortByCreated(docs), fromCache };
}

/** Rentals of my tools (I am the owner) — incoming requests and hand-overs. */
export async function listOwnerRentals(uid) {
  const { docs, fromCache } = await readDocs(query(rentalsCol, where('ownerId', '==', uid)));
  return { items: sortByCreated(docs), fromCache };
}

export async function listProjectRentals(uid, projectId) {
  const { docs, fromCache } = await readDocs(query(rentalsCol, where('userId', '==', uid), where('projectId', '==', projectId)));
  return { items: sortByCreated(docs), fromCache };
}

/** Public availability for one tool (dates only, no personal data). */
export async function getToolBookings(toolId) {
  const { docs, fromCache } = await readDocs(query(collection(db, 'toolBookings'), where('toolId', '==', toolId), where('active', '==', true)));
  const today = todayISO();
  return {
    items: docs.filter((b) => b.endDate >= today).sort((a, b) => a.startDate.localeCompare(b.startDate)),
    fromCache,
  };
}

/** Step 1 (renter): send a rental request. Dates are held and the cost is reserved from the project budget. */
export async function requestRental({ user, tool, projectId, startDate, endDate }) {
  requireOnline();
  // Re-read everything from the server right before writing — the screen may be stale.
  const [projectSnap, bookingsSnap, projectRentalsSnap] = await Promise.all([
    getDocFromServer(doc(db, 'users', user.uid, 'projects', projectId)),
    getDocsFromServer(query(collection(db, 'toolBookings'), where('toolId', '==', tool.id), where('active', '==', true))),
    getDocsFromServer(query(rentalsCol, where('userId', '==', user.uid), where('projectId', '==', projectId))),
  ]);
  if (!projectSnap.exists()) throw new AppError('errors.projectMissing');
  const projectRentals = projectRentalsSnap.docs.map((d) => d.data());
  const project = { id: projectSnap.id, ...projectSnap.data(), spent: spentOnProject(projectRentals, projectId) };
  const bookings = bookingsSnap.docs.map((d) => d.data());

  const { errors, isValid, quote } = validateRental({ tool, project, startDate, endDate, bookings, userId: user.uid });
  if (!isValid) {
    const first = Object.values(errors)[0];
    const err = new AppError(first.key, first.params);
    err.fieldErrors = errors;
    throw err;
  }

  const now = Date.now();
  const rentalRef = doc(rentalsCol);
  const rental = {
    userId: user.uid,
    renterName: user.displayName || user.email,
    renterEmail: user.email,
    ownerId: tool.ownerId,
    ownerName: tool.ownerName,
    toolId: tool.id,
    toolName: tool.name,
    toolCategory: tool.category,
    toolImage: tool.image,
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
    status: 'requested',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(rentalRef, rental);
  batch.set(doc(db, 'toolBookings', rentalRef.id), { toolId: tool.id, startDate, endDate, active: true });
  if (project.status === 'planned') batch.update(projectSnap.ref, { status: 'in-progress', updatedAt: now });
  await batch.commit();
  invalidateToolsCache();
  return { id: rentalRef.id, ...rental };
}

/**
 * Applies one transition of the state machine as an atomic batch.
 * `extra` holds the fields that this transition is allowed to change (see firestore.rules).
 */
async function transition(role, action, rental, extra = {}) {
  requireOnline();
  if (!canDo(role, action, rental)) throw new AppError('errors.badTransition');
  const now = Date.now();
  const changes = { status: TRANSITIONS[role][action].to, updatedAt: now, ...extra };
  const batch = writeBatch(db);
  batch.update(doc(db, 'rentals', rental.id), changes);
  // Rejected / cancelled / returned → the tool's dates become free again.
  if (['rejected', 'cancelled', 'returned'].includes(changes.status)) {
    batch.update(doc(db, 'toolBookings', rental.id), { active: false });
  }
  await batch.commit();
  invalidateToolsCache();
  return { ...rental, ...changes };
}

// ----- Renter side -----
export const cancelRental = (rental) => transition('renter', 'cancel', rental, { cancelledAt: Date.now() });
export const confirmReceipt = (rental) => transition('renter', 'confirmReceipt', rental, { receivedAt: Date.now() });
export const markReturned = (rental) => transition('renter', 'markReturned', rental, { returnedOn: todayISO(), returnMarkedAt: Date.now() });

// ----- Owner side -----
export const approveRental = (rental) => transition('owner', 'approve', rental, { decidedAt: Date.now() });
export const rejectRental = (rental) => transition('owner', 'reject', rental, { decidedAt: Date.now() });
export const handOver = (rental) => transition('owner', 'handOver', rental, { handedOverAt: Date.now() });
/** Late fee is counted up to the day the renter said they returned the tool. */
export const confirmReturn = (rental) =>
  transition('owner', 'confirmReturn', rental, { lateFee: lateFeeFor(rental, rental.returnedOn || todayISO()), returnedAt: Date.now() });
