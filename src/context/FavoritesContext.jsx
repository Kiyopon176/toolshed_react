import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  guestFavorites,
  listFavorites,
  addFavorite,
  removeFavorite,
  updateFavoriteNote,
  mergeGuestFavorites,
  toFavorite,
} from '../services/favoritesService';
import { dataErrorMessage } from '../services/firestoreHelpers';

const FavoritesContext = createContext(null);

/**
 * Shared personalised state: saved tools.
 * Guests → localStorage (temporary). Signed-in → Firestore (per user), guest items merged on login.
 */
export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [favorites, setFavorites] = useState(() => guestFavorites.list());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!uid) {
      setFavorites(guestFavorites.list());
      setError(null);
      return undefined;
    }
    setLoading(true);
    mergeGuestFavorites(uid)
      .catch(() => 0)
      .then(() => listFavorites(uid))
      .then((list) => {
        if (!cancelled) setFavorites(list);
      })
      .catch((e) => {
        if (!cancelled) setError(dataErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.toolId)), [favorites]);
  const isFavorite = useCallback((toolId) => favoriteIds.has(toolId), [favoriteIds]);

  /** Optimistic update with rollback on failure. */
  const mutate = useCallback(
    async (next, remote) => {
      const prev = favorites;
      setFavorites(next);
      if (!uid) {
        guestFavorites.save(next);
        return;
      }
      try {
        await remote();
      } catch (e) {
        setFavorites(prev);
        throw e; // UI translates it with t(dataErrorMessage(e))
      }
    },
    [favorites, uid],
  );

  const toggleFavorite = useCallback(
    (tool) => {
      if (favoriteIds.has(tool.id)) {
        return mutate(
          favorites.filter((f) => f.toolId !== tool.id),
          () => removeFavorite(uid, tool.id),
        ).then(() => false);
      }
      const fav = toFavorite(tool);
      return mutate([fav, ...favorites], () => addFavorite(uid, fav)).then(() => true);
    },
    [favoriteIds, favorites, mutate, uid],
  );

  const removeFav = useCallback(
    (toolId) => mutate(favorites.filter((f) => f.toolId !== toolId), () => removeFavorite(uid, toolId)),
    [favorites, mutate, uid],
  );

  const updateNote = useCallback(
    (toolId, note) =>
      mutate(
        favorites.map((f) => (f.toolId === toolId ? { ...f, note } : f)),
        () => updateFavoriteNote(uid, toolId, note),
      ),
    [favorites, mutate, uid],
  );

  const value = useMemo(
    () => ({ favorites, loading, error, isFavorite, toggleFavorite, removeFavorite: removeFav, updateNote, isGuest: !uid }),
    [favorites, loading, error, isFavorite, toggleFavorite, removeFav, updateNote, uid],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

/** Business-logic hook for saved tools. */
export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside <FavoritesProvider>');
  return ctx;
}
