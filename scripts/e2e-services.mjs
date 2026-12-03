// End-to-end check of the service layer against the real Firebase project.
// Loads the app's own service modules through Vite (so import.meta.env works) and runs the
// full two-sided workflow with two real accounts — an OWNER who lists a tool and a RENTER:
//   listing CRUD → project CRUD → search → request → double handshake → late fee/reject/cancel
//   → favorites → security rules (illegal transitions, foreign data, renting own tool).
// Usage: node scripts/e2e-services.mjs
import { createServer } from 'vite';
import assert from 'node:assert/strict';

if (!globalThis.navigator) globalThis.navigator = { onLine: true };
else if (globalThis.navigator.onLine === undefined) Object.defineProperty(globalThis.navigator, 'onLine', { value: true });

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (p) => vite.ssrLoadModule(p);

const { auth, db } = await load('/src/services/firebase.js');
const { authService } = await load('/src/services/authService.js');
const tools = await load('/src/services/toolsService.js');
const projects = await load('/src/services/projectsService.js');
const rentals = await load('/src/services/rentalsService.js');
const favs = await load('/src/services/favoritesService.js');
const { todayISO, addDays } = await load('/src/utils/dates.js');
const { collection, query, where, getDocs, doc, updateDoc } = await import('firebase/firestore');
const { signInWithEmailAndPassword, signOut } = await import('firebase/auth');

let step = 0;
const ok = (msg) => console.log(`  ✔ ${++step}. ${msg}`);
const expectReject = async (p, re, msg) => {
  try {
    await p;
  } catch (e) {
    if (re && !re.test(`${e.message} ${e.code}`)) throw new Error(`${msg}: unexpected error ${e.message}`);
    return ok(msg);
  }
  throw new Error(`${msg}: expected rejection`);
};
const PASSWORD = 'Test#1234';
const as = async (email) => {
  await signOut(auth);
  const cred = await signInWithEmailAndPassword(auth, email, PASSWORD);
  return { uid: cred.user.uid, email, displayName: cred.user.displayName };
};

const stamp = Date.now();
const ownerEmail = `e2e-owner-${stamp}@toolshed.demo`;
const renterEmail = `e2e-renter-${stamp}@toolshed.demo`;

// ---------- Owner lists a tool ----------
await authService.signup({ name: 'E2E Owner', email: ownerEmail, password: PASSWORD });
let owner = await as(ownerEmail);
const toolForm = {
  name: 'E2E Hammer Drill', brand: 'Bosch', model: 'X1', category: 'drills', description: 'Test listing for e2e checks.',
  features: 'Case, 2 bits', pricePerDay: '10', deposit: '40', condition: 'good', powerSource: 'corded',
  district: 'Almaly', deliveryAvailable: false, minRentalDays: '1', weightKg: '2.5',
};
const listed = await tools.createTool(owner, toolForm);
ok(`owner listed a tool (${listed.id})`);
await tools.updateTool(listed.id, { ...toolForm, pricePerDay: '12' });
const tool = await tools.getTool(listed.id);
assert.equal(tool.pricePerDay, 12);
assert.equal(tool.priceTier, 'standard');
ok('owner edited the listing (price 10 → 12, tier recalculated)');
const found = await tools.listTools({ q: 'e2e hammer', sort: 'createdAt-desc' });
assert.ok(found.items.some((t) => t.id === listed.id));
ok('new listing is found by server-side search');
const mine = await tools.listMyTools(owner.uid);
assert.ok(mine.items.some((t) => t.id === listed.id));
ok('"my tools" lists it');

// ---------- Renter ----------
await signOut(auth);
await authService.signup({ name: 'E2E Renter', email: renterEmail, password: PASSWORD });
let renter = await as(renterEmail);
const project = await projects.createProject(renter.uid, {
  title: 'E2E Fence repair', description: 'test', type: 'repair', status: 'planned',
  startDate: todayISO(), endDate: addDays(todayISO(), 30), budget: 100,
});
ok('renter created a project');
await expectReject(tools.updateTool(listed.id, { ...toolForm, pricePerDay: '1' }), /permission/i, "renter cannot edit someone else's tool");

const r1 = await rentals.requestRental({ user: renter, tool, projectId: project.id, startDate: todayISO(), endDate: addDays(todayISO(), 2) });
assert.equal(r1.status, 'requested');
assert.equal(r1.discountPct, 10);
ok(`rental requested: 3 days → $${r1.total} (10% off), status=requested`);
let p = await projects.getProject(renter.uid, project.id);
assert.equal(p.spent, r1.total);
assert.equal(p.status, 'in-progress');
ok('budget reserved (spent derived from rentals) + project → in-progress');

await expectReject(
  rentals.requestRental({ user: renter, tool, projectId: project.id, startDate: addDays(todayISO(), 1), endDate: addDays(todayISO(), 3) }),
  /alreadyBooked/,
  'overlapping request rejected (pending request holds the dates)',
);
// Renter tries to approve their own request by writing directly (bypassing the UI)
await expectReject(updateDoc(doc(db, 'rentals', r1.id), { status: 'approved', updatedAt: 1, decidedAt: 1 }), /permission/i, 'renter cannot approve their own request (rules)');
await expectReject(updateDoc(doc(db, 'rentals', r1.id), { status: 'active', updatedAt: 1, receivedAt: 1 }), /permission/i, 'renter cannot skip the handshake (rules)');

// ---------- Owner: approve + hand over ----------
owner = await as(ownerEmail);
const incoming = await rentals.listOwnerRentals(owner.uid);
let r = incoming.items.find((x) => x.id === r1.id);
assert.ok(r, 'owner sees the request');
ok('owner sees the incoming request');
await expectReject(updateDoc(doc(db, 'rentals', r.id), { status: 'returned', updatedAt: 1, lateFee: 0, returnedAt: 1 }), /permission/i, 'owner cannot jump to "returned" (rules)');
await expectReject(rentals.requestRental({ user: owner, tool, projectId: 'x', startDate: todayISO(), endDate: todayISO() }), /ownTool|projectMissing|permission/, 'owner cannot rent their own tool');
r = await rentals.approveRental(r);
r = await rentals.handOver(r);
assert.equal(r.status, 'handover');
ok('owner approved and marked "handed over" (handshake #1, owner side)');

// ---------- Renter confirms receipt, later returns ----------
renter = await as(renterEmail);
[r] = (await rentals.listRentals(renter.uid)).items.filter((x) => x.id === r1.id);
r = await rentals.confirmReceipt(r);
assert.equal(r.status, 'active');
ok('renter confirmed receipt → active (handshake #1 complete)');
r = await rentals.markReturned({ ...r });
assert.equal(r.status, 'returning');
ok('renter marked "returned" (handshake #2, renter side)');

owner = await as(ownerEmail);
[r] = (await rentals.listOwnerRentals(owner.uid)).items.filter((x) => x.id === r1.id);
r = await rentals.confirmReturn(r);
assert.equal(r.status, 'returned');
assert.equal(r.lateFee, 0);
ok('owner confirmed the return → returned, no late fee (handshake #2 complete)');
let bookings = await rentals.getToolBookings(listed.id);
assert.ok(!bookings.items.some((b) => b.startDate === todayISO()), 'dates released');
ok('tool dates released in the public calendar');

// ---------- Reject + cancel flows ----------
renter = await as(renterEmail);
const r2 = await rentals.requestRental({ user: renter, tool, projectId: project.id, startDate: addDays(todayISO(), 5), endDate: addDays(todayISO(), 5) });
const r3 = await rentals.requestRental({ user: renter, tool, projectId: project.id, startDate: addDays(todayISO(), 8), endDate: addDays(todayISO(), 8) });
await expectReject(
  rentals.requestRental({ user: renter, tool, projectId: project.id, startDate: addDays(todayISO(), 10), endDate: addDays(todayISO(), 19) }),
  /overBudget/,
  'request over the remaining budget rejected',
);
owner = await as(ownerEmail);
await rentals.rejectRental({ ...r2 });
ok('owner rejected a request');
renter = await as(renterEmail);
await rentals.cancelRental({ ...r3 });
ok('renter cancelled a request');
p = await projects.getProject(renter.uid, project.id);
assert.equal(p.spent, r1.total);
ok(`budget refunded for rejected + cancelled → spent = $${p.spent}`);
await expectReject(projects.listProjects('someone-else'), /permission|access/i, "cannot read another user's projects");
await expectReject(getDocs(query(collection(db, 'rentals'))), /permission/i, 'cannot list all rentals');

// ---------- Favorites ----------
await favs.addFavorite(renter.uid, favs.toFavorite(tool));
await favs.updateFavoriteNote(renter.uid, tool.id, 'for the fence');
let f = await favs.listFavorites(renter.uid);
assert.equal(f[0].note, 'for the fence');
await favs.removeFavorite(renter.uid, tool.id);
ok('favorites add / update note / remove');

// ---------- Delete guards + cleanup ----------
const r4 = await rentals.requestRental({ user: renter, tool, projectId: project.id, startDate: addDays(todayISO(), 12), endDate: addDays(todayISO(), 12) });
await expectReject(projects.deleteProject(renter.uid, project.id), /openRentals/, 'cannot delete a project with open rentals');
owner = await as(ownerEmail);
await expectReject(tools.deleteTool(owner.uid, listed.id), /toolHasRentals/, 'cannot delete a listing with open rentals');
await rentals.rejectRental({ ...r4 });
await tools.deleteTool(owner.uid, listed.id);
await expectReject(tools.getTool(listed.id), /not found/i, 'listing deleted after the request was rejected');
await auth.currentUser.delete();
renter = await as(renterEmail);
await projects.deleteProject(renter.uid, project.id);
await auth.currentUser.delete();
ok('cleanup: project and both test accounts deleted');

console.log('\nALL CHECKS PASSED');
await vite.close();
process.exit(0);
