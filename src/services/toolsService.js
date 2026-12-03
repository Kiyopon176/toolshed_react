import {
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDocsFromServer,
  getDocsFromCache,
  getDocFromServer,
  getDocFromCache,
  getCountFromServer,
  addDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { NotFoundError, OfflineError, AppError, isNetworkError } from './errors';
import { readDocs } from './firestoreHelpers';

export { NotFoundError, OfflineError, AppError, isNetworkError };
import { SORT_OPTIONS, PAGE_SIZES, DISTRICTS, CATEGORIES } from './models';
import { priceTierOf, buildSearchTokens, categorySearchWords } from '../utils/toolText';
import { isOpen } from '../utils/rentalLogic';

/**
 * Tools API — the primary entity.
 *
 * listTools(params) supports, at the database level:
 *   q          — keyword search (prefix match on name/brand/category words)
 *   category, district, condition, power, tier, delivery — 6 equality filters
 *   sort       — "<field>-<asc|desc>" (price, rating, newest, name)
 *   page, pageSize
 *
 * Caching:
 *   - in-memory response cache (TTL) + in-flight de-duplication → no duplicate requests
 *     for the same parameters;
 *   - network-first: try the server, fall back to Firestore's IndexedDB cache when offline.
 */

const toolsCol = collection(db, 'tools');
const CACHE_TTL = 2 * 60 * 1000;
const responseCache = new Map(); // key -> { value, time }
const inFlight = new Map(); // key -> Promise
const cursorCache = new Map(); // `${filterKey}|${page}` -> last DocumentSnapshot of that page


const toTool = (snap) => ({ id: snap.id, ...snap.data() });


/** Network-first read of a query: server, then local cache (only when the network failed). */
async function fetchDocs(q) {
  try {
    if (!navigator.onLine) throw new OfflineError();
    return { snap: await getDocsFromServer(q), fromCache: false };
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    const snap = await getDocsFromCache(q).catch(() => {
      throw new OfflineError();
    });
    if (snap.empty) throw new OfflineError();
    return { snap, fromCache: true };
  }
}

function withCache(key, loader) {
  const hit = responseCache.get(key);
  if (hit && Date.now() - hit.time < CACHE_TTL) return Promise.resolve(hit.value);
  if (inFlight.has(key)) return inFlight.get(key);
  const p = loader()
    .then((value) => {
      if (!value.fromCache) responseCache.set(key, { value, time: Date.now() });
      return value;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
}

/** Clears cached list responses (used after data changes / pull-to-refresh). */
export function invalidateToolsCache() {
  responseCache.clear();
  cursorCache.clear();
}

/** Chooses the most selective search word; tokens are stored as word prefixes. */
export function searchTokenOf(q) {
  const words = (q || '')
    .toLowerCase()
    .split(/[^a-z0-9äöüа-яёәғқңөұүһі]+/i)
    .filter((w) => w.length >= 2)
    .map((w) => w.slice(0, 20)); // tokens are stored up to 20 chars
  if (!words.length) return null;
  return words.sort((a, b) => b.length - a.length)[0];
}

/** Normalises raw params (e.g. from the URL) into a safe, canonical object. */
export function normalizeToolParams(raw = {}) {
  const sort = SORT_OPTIONS.includes(raw.sort) ? raw.sort : SORT_OPTIONS[0];
  const pageSize = PAGE_SIZES.includes(Number(raw.pageSize)) ? Number(raw.pageSize) : PAGE_SIZES[1];
  const page = Math.max(1, Math.floor(Number(raw.page)) || 1);
  return {
    q: (raw.q || '').trim(),
    category: raw.category || '',
    district: raw.district || '',
    condition: raw.condition || '',
    power: raw.power || '',
    tier: raw.tier || '',
    delivery: raw.delivery === 'true' || raw.delivery === true ? 'true' : '',
    sort,
    page,
    pageSize,
  };
}

function buildFilters(p) {
  const c = [];
  const token = searchTokenOf(p.q);
  if (token) c.push(where('searchTokens', 'array-contains', token));
  if (p.category) c.push(where('category', '==', p.category));
  if (p.district) c.push(where('district', '==', p.district));
  if (p.condition) c.push(where('condition', '==', p.condition));
  if (p.power) c.push(where('powerSource', '==', p.power));
  if (p.tier) c.push(where('priceTier', '==', p.tier));
  if (p.delivery === 'true') c.push(where('deliveryAvailable', '==', true));
  return c;
}

async function countTools(filters, filterKey) {
  return withCache(`count:${filterKey}`, async () => {
    const res = await getCountFromServer(query(toolsCol, ...filters));
    return { total: res.data().count, fromCache: false };
  });
}

/** Finds the cursor (last doc of page-1) so the requested page can start after it. */
async function cursorFor(filters, order, sortKey, page, pageSize) {
  if (page <= 1) return null;
  const known = cursorCache.get(`${sortKey}|${pageSize}|${page - 1}`);
  if (known) return known;
  // Deep link (e.g. page=4 after refresh): read the preceding range once and remember all cursors.
  const { snap } = await fetchDocs(query(toolsCol, ...filters, ...order, limit((page - 1) * pageSize)));
  if (snap.size < (page - 1) * pageSize) return undefined; // page is out of range
  snap.docs.forEach((d, i) => {
    if ((i + 1) % pageSize === 0) cursorCache.set(`${sortKey}|${pageSize}|${(i + 1) / pageSize}`, d);
  });
  return snap.docs[snap.docs.length - 1];
}

/**
 * @param {object} rawParams
 * @returns {Promise<{items: Tool[], total: number|null, page: number, pageSize: number, totalPages: number|null, fromCache: boolean}>}
 */
export function listTools(rawParams) {
  const p = normalizeToolParams(rawParams);
  const key = JSON.stringify(p);
  return withCache(`list:${key}`, async () => {
    const filters = buildFilters(p);
    const [field, dir] = p.sort.split('-');
    const order = [orderBy(field, dir)];
    const filterKey = JSON.stringify({ ...p, page: 0, sort: '', pageSize: 0 });
    const sortKey = `${filterKey}|${p.sort}`;

    const countPromise = countTools(filters, filterKey).catch(() => ({ total: null }));
    const cursor = await cursorFor(filters, order, sortKey, p.page, p.pageSize);

    let items = [];
    let fromCache = false;
    if (cursor !== undefined) {
      const pageQuery = cursor
        ? query(toolsCol, ...filters, ...order, startAfter(cursor), limit(p.pageSize))
        : query(toolsCol, ...filters, ...order, limit(p.pageSize));
      const res = await fetchDocs(pageQuery);
      items = res.snap.docs.map(toTool);
      fromCache = res.fromCache;
      const last = res.snap.docs[res.snap.docs.length - 1];
      if (last && res.snap.size === p.pageSize) cursorCache.set(`${sortKey}|${p.pageSize}|${p.page}`, last);
    }
    const { total } = await countPromise;
    return {
      items,
      total,
      page: p.page,
      pageSize: p.pageSize,
      totalPages: total == null ? null : Math.max(1, Math.ceil(total / p.pageSize)),
      fromCache,
    };
  });
}

/** Details endpoint — fetched separately from the list. */
export function getTool(id) {
  if (!id || typeof id !== 'string' || id.includes('/') || id.length > 128) {
    return Promise.reject(new NotFoundError('Tool not found'));
  }
  return withCache(`tool:${id}`, async () => {
    const ref = doc(db, 'tools', id);
    let snap;
    let fromCache = false;
    try {
      if (!navigator.onLine) throw new OfflineError();
      snap = await getDocFromServer(ref);
    } catch (err) {
      if (!isNetworkError(err)) throw err;
      snap = await getDocFromCache(ref).catch(() => {
        throw new OfflineError();
      });
      fromCache = true;
    }
    if (!snap.exists()) throw new NotFoundError('Tool not found');
    return { ...toTool(snap), fromCache };
  });
}

export function getFeaturedTools(count = 4) {
  return withCache(`featured:${count}`, async () => {
    const { snap, fromCache } = await fetchDocs(query(toolsCol, orderBy('rating', 'desc'), limit(count)));
    return { items: snap.docs.map(toTool), fromCache };
  });
}

/** Catalog breakdown for the dashboard: number of tools per district and per category (server-side counts). */
export function getCatalogBreakdown() {
  return withCache('breakdown', async () => {
    const [byDistrict, byCategory] = await Promise.all([
      Promise.all(
        DISTRICTS.map(async (d) => ({
          key: d,
          count: (await getCountFromServer(query(toolsCol, where('district', '==', d)))).data().count,
        })),
      ),
      Promise.all(
        CATEGORIES.map(async (c) => ({
          key: c.value,
          count: (await getCountFromServer(query(toolsCol, where('category', '==', c.value)))).data().count,
        })),
      ),
    ]);
    return { byDistrict, byCategory, fromCache: false };
  });
}

// ---------------------------------------------------------------------------
// My listings — neighbours put their own tools up for rent (owner-side CRUD).
// Derived fields (search tokens, price tier, lowercase name) are computed here,
// so the catalog query above works for user-created tools exactly like for seeded ones.
// ---------------------------------------------------------------------------

function toolPayload(data) {
  const name = data.name.trim();
  const brand = data.brand.trim();
  const pricePerDay = Number(data.pricePerDay);
  return {
    name,
    nameLower: name.toLowerCase(),
    brand,
    model: (data.model || '').trim() || '—',
    category: data.category,
    description: data.description.trim(),
    features: data.features
      .split(/[\n,]/)
      .map((f) => f.trim())
      .filter(Boolean)
      .slice(0, 8),
    pricePerDay,
    priceTier: priceTierOf(pricePerDay),
    deposit: Number(data.deposit),
    condition: data.condition,
    powerSource: data.powerSource,
    district: data.district,
    deliveryAvailable: Boolean(data.deliveryAvailable),
    minRentalDays: Number(data.minRentalDays),
    weightKg: Number(data.weightKg),
    image: `/img/tools/${data.category}.svg`,
    searchTokens: buildSearchTokens(name, brand, categorySearchWords(data.category)),
  };
}

export async function listMyTools(uid) {
  const { docs, fromCache } = await readDocs(query(toolsCol, where('ownerId', '==', uid)));
  return { items: docs.sort((a, b) => b.createdAt - a.createdAt), fromCache };
}

export async function createTool(user, data) {
  if (!navigator.onLine) throw new OfflineError('errors.offlineWrite');
  const now = Date.now();
  const tool = {
    ...toolPayload(data),
    ownerId: user.uid,
    ownerName: user.displayName || user.email,
    rating: 0,
    reviewsCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  const ref = await addDoc(toolsCol, tool);
  invalidateToolsCache();
  return { id: ref.id, ...tool };
}

export async function updateTool(toolId, data) {
  if (!navigator.onLine) throw new OfflineError('errors.offlineWrite');
  const changes = { ...toolPayload(data), updatedAt: Date.now() };
  await updateDoc(doc(db, 'tools', toolId), changes);
  invalidateToolsCache();
  return changes;
}

/** A listing cannot be removed while someone has an open rental for it. */
export async function deleteTool(uid, toolId) {
  if (!navigator.onLine) throw new OfflineError('errors.offlineWrite');
  const { docs } = await readDocs(query(collection(db, 'rentals'), where('ownerId', '==', uid), where('toolId', '==', toolId)));
  const open = docs.filter(isOpen);
  if (open.length) throw new AppError('errors.toolHasRentals', { count: open.length });
  await deleteDoc(doc(db, 'tools', toolId));
  invalidateToolsCache();
}
