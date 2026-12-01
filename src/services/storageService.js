// The only module in the app that touches localStorage.
// Components never call localStorage directly — they go through hooks that use this service.

const PREFIX = 'toolshed:';

function safeGet(key) {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export const storageService = {
  getJSON(key, fallback) {
    const raw = safeGet(key);
    if (raw == null) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  setJSON(key, value) {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage full or disabled — ignore, data is only a guest convenience */
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  },
};

export const STORAGE_KEYS = {
  guestFavorites: 'guest-favorites',
  recentlyViewed: 'recently-viewed',
  language: 'language',
  theme: 'theme',
};
