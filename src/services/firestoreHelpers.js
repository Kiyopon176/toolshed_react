import { getDocsFromServer, getDocsFromCache, getDocFromServer, getDocFromCache } from 'firebase/firestore';
import { OfflineError, isNetworkError } from './toolsService';

/** Network-first query: server first, IndexedDB cache as fallback when the network is unavailable. */
export async function readDocs(q) {
  try {
    if (!navigator.onLine) throw new OfflineError();
    const snap = await getDocsFromServer(q);
    return { docs: snap.docs.map((d) => ({ id: d.id, ...d.data() })), fromCache: false };
  } catch (err) {
    // Permission / validation errors must surface — only network failures fall back to the cache.
    if (!isNetworkError(err)) throw err;
    try {
      const snap = await getDocsFromCache(q);
      return { docs: snap.docs.map((d) => ({ id: d.id, ...d.data() })), fromCache: true };
    } catch {
      throw new OfflineError();
    }
  }
}

/** Network-first single document read. Returns null when the document does not exist. */
export async function readDoc(ref) {
  let snap;
  try {
    if (!navigator.onLine) throw new OfflineError();
    snap = await getDocFromServer(ref);
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    try {
      snap = await getDocFromCache(ref);
    } catch {
      throw new OfflineError();
    }
  }
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

/** Writes need a server round-trip to confirm success, so we refuse them clearly while offline. */
export function requireOnline() {
  if (!navigator.onLine) {
    throw new OfflineError('errors.offlineWrite');
  }
}

/**
 * Maps any error to an i18n descriptor ({ key, params }) — or the raw message
 * for unexpected errors. Render it with `t(dataErrorMessage(err))`.
 */
export function dataErrorMessage(err) {
  if (!err) return 'errors.generic';
  if (typeof err === 'string') return err;
  if (err.i18n) return err.i18n;
  if (err.code === 'permission-denied') return { key: 'errors.permission' };
  if (err.code === 'unavailable') return { key: 'errors.unavailable' };
  return err.message || 'errors.generic';
}
