import { collection, doc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { readDocs, requireOnline } from './firestoreHelpers';
import { storageService, STORAGE_KEYS } from './storageService';

/**
 * Favorites ("Saved tools") — the personalised feature.
 *  - Guests: stored temporarily in localStorage (via storageService).
 *  - Signed-in users: users/{uid}/favorites/{toolId} in Firestore (private, survives logout/login).
 *  - On login, guest favorites are merged into the account and the local copy is cleared.
 */

const favCol = (uid) => collection(db, 'users', uid, 'favorites');

/** Snapshot of the tool stored with the favorite so the list renders without extra requests. */
export const toFavorite = (tool, note = '') => ({
  toolId: tool.id,
  name: tool.name,
  category: tool.category,
  pricePerDay: tool.pricePerDay,
  district: tool.district,
  image: tool.image,
  note,
  addedAt: Date.now(),
});

export const guestFavorites = {
  list: () => storageService.getJSON(STORAGE_KEYS.guestFavorites, []),
  save: (list) => storageService.setJSON(STORAGE_KEYS.guestFavorites, list),
  clear: () => storageService.remove(STORAGE_KEYS.guestFavorites),
};

export async function listFavorites(uid) {
  const { docs } = await readDocs(favCol(uid));
  return docs.map(({ id, ...f }) => ({ ...f, toolId: id })).sort((a, b) => b.addedAt - a.addedAt);
}

export async function addFavorite(uid, favorite) {
  requireOnline();
  const { toolId, ...rest } = favorite;
  await setDoc(doc(favCol(uid), toolId), rest);
}

export async function updateFavoriteNote(uid, toolId, note) {
  requireOnline();
  await updateDoc(doc(favCol(uid), toolId), { note: note.slice(0, 200) });
}

export async function removeFavorite(uid, toolId) {
  requireOnline();
  await deleteDoc(doc(favCol(uid), toolId));
}

/** Moves guest favorites into the user's account. Returns how many were merged. */
export async function mergeGuestFavorites(uid) {
  const guest = guestFavorites.list();
  if (!guest.length || !navigator.onLine) return 0;
  const batch = writeBatch(db);
  guest.forEach(({ toolId, ...rest }) => batch.set(doc(favCol(uid), toolId), rest, { merge: true }));
  await batch.commit();
  guestFavorites.clear();
  return guest.length;
}
