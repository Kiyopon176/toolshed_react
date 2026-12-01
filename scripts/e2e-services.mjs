// End-to-end check of the service layer against the real Firebase project.
// Loads the app's own service modules through Vite (so import.meta.env works) and
// runs the full workflow: signup → project CRUD → search → rent → conflicts → return/cancel → favorites → security.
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
const { collection, query, where, getDocs } = await import('firebase/firestore');

let step = 0;
const ok = (msg) => console.log(`  ✔ ${++step}. ${msg}`);
const expectReject = async (p, re, msg) => {
  try {
    await p;
  } catch (e) {
    if (re && !re.test(e.message + ' ' + e.code)) throw new Error(`${msg}: unexpected error ${e.message}`);
    return ok(msg);
  }
  throw new Error(`${msg}: expected rejection`);
};

const email = `e2e-${Date.now()}@toolshed.demo`;
const user = await authService.signup({ name: 'E2E Tester', email, password: 'Test#1234' });
ok(`signup ${email}`);

// --- Tools API
const page1 = await tools.listTools({ sort: 'pricePerDay-asc', pageSize: 6 });
assert.equal(page1.items.length, 6);
assert.ok(page1.total >= 100, 'catalog has 100+ items');
assert.ok(page1.items.every((t, i, a) => !i || a[i - 1].pricePerDay <= t.pricePerDay), 'sorted by price');
ok(`list page 1: ${page1.items.length} items of ${page1.total}, sorted by price`);

const page3 = await tools.listTools({ sort: 'pricePerDay-asc', pageSize: 6, page: 3 });
assert.equal(page3.items.length, 6);
assert.ok(page3.items[0].pricePerDay >= page1.items[5].pricePerDay);
assert.ok(!page3.items.some((t) => page1.items.find((x) => x.id === t.id)), 'no overlap between pages');
ok('deep link to page 3 works (cursor pagination)');

const filtered = await tools.listTools({ q: 'drill', category: 'drills', power: 'battery', sort: 'rating-desc' });
assert.ok(filtered.items.every((t) => t.category === 'drills' && t.powerSource === 'battery'));
ok(`search "drill" + 2 filters → ${filtered.total} results`);

const tool = await tools.getTool(page1.items[0].id);
assert.equal(tool.id, page1.items[0].id);
ok(`details: ${tool.name}`);
await expectReject(tools.getTool('does-not-exist-123'), /not found/i, 'invalid tool id → NotFoundError');

// --- Projects CRUD
const start = addDays(todayISO(), 2);
const project = await projects.createProject(user.uid, {
  title: 'E2E Fence repair', description: 'test', type: 'repair', status: 'planned',
  startDate: todayISO(), endDate: addDays(todayISO(), 30), budget: 60,
});
ok('create project');
await projects.updateProject(user.uid, project.id, { ...project, title: 'E2E Fence repair v2', budget: 80 });
const reread = await projects.getProject(user.uid, project.id);
assert.equal(reread.title, 'E2E Fence repair v2');
assert.equal(reread.budget, 80);
ok('update project persists');
const list = await projects.listProjects(user.uid);
assert.ok(list.items.some((p) => p.id === project.id));
ok('list projects');

// --- Business operation: rent
const cheap = page1.items.find((t) => t.minRentalDays === 1);
const r1 = await rentals.rentTool({ user, tool: cheap, projectId: project.id, startDate: start, endDate: addDays(start, 2) });
assert.equal(r1.days, 3);
assert.equal(r1.discountPct, 10);
ok(`rent ${cheap.name} for 3 days → $${r1.total} (10% discount)`);

const afterRent = await projects.getProject(user.uid, project.id);
assert.equal(afterRent.spent, r1.total);
assert.equal(afterRent.status, 'in-progress');
ok('project spent updated + status → in-progress');

const bookings = await rentals.getToolBookings(cheap.id);
assert.ok(bookings.items.some((b) => b.startDate === start));
assert.ok(!('userId' in bookings.items[0]), 'public calendar has no user data');
ok('public availability calendar shows the booking (no user data)');

await expectReject(
  rentals.rentTool({ user, tool: cheap, projectId: project.id, startDate: addDays(start, 1), endDate: addDays(start, 3) }),
  /alreadyBooked/,
  'overlapping booking rejected',
);
const pricey = (await tools.listTools({ sort: 'pricePerDay-desc', pageSize: 6 })).items[0];
await expectReject(
  rentals.rentTool({ user, tool: pricey, projectId: project.id, startDate: start, endDate: addDays(start, 6) }),
  /overBudget/,
  'rental over budget rejected',
);

// cancel (upcoming) → budget refunded
await rentals.cancelRental(user.uid, r1);
const afterCancel = await projects.getProject(user.uid, project.id);
assert.equal(afterCancel.spent, 0);
ok('cancel upcoming rental → budget refunded');

// active rental starting today, then return
const r2 = await rentals.rentTool({ user, tool: cheap, projectId: project.id, startDate: todayISO(), endDate: addDays(todayISO(), 1) });
await expectReject(projects.deleteProject(user.uid, project.id), /openRentals/, 'cannot delete project with tools out');
const returned = await rentals.returnTool(user.uid, r2);
assert.equal(returned.status, 'returned');
assert.equal(returned.lateFee, 0);
ok('return active rental (no late fee)');
const mine = await rentals.listRentals(user.uid);
assert.equal(mine.items.length, 2);
ok('rental history has 2 records');

// --- Favorites
await favs.addFavorite(user.uid, favs.toFavorite(cheap));
await favs.updateFavoriteNote(user.uid, cheap.id, 'for the fence');
let f = await favs.listFavorites(user.uid);
assert.equal(f[0].note, 'for the fence');
await favs.removeFavorite(user.uid, cheap.id);
f = await favs.listFavorites(user.uid);
assert.equal(f.length, 0);
ok('favorites add / update note / remove');

// --- Security rules
await expectReject(getDocs(query(collection(db, 'rentals'))), /permission/i, 'cannot list all rentals');
await expectReject(
  getDocs(query(collection(db, 'rentals'), where('userId', '==', 'someone-else'))),
  /permission/i,
  "cannot read another user's rentals",
);
await expectReject(projects.listProjects('someone-else'), /permission|access/i, "cannot read another user's projects");

// cleanup
await projects.deleteProject(user.uid, project.id);
await expectReject(projects.getProject(user.uid, project.id), /not found/i, 'delete project');
await auth.currentUser.delete();
ok('test user deleted');

console.log('\nALL CHECKS PASSED');
await vite.close();
process.exit(0);
