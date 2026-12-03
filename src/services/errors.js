// Error types shared by all services. Messages are i18n keys, translated by the UI.

export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class OfflineError extends Error {
  /** @param {string} key  i18n key of the message */
  constructor(key = 'errors.offline') {
    super(key);
    this.name = 'OfflineError';
    this.i18n = { key };
  }
}

/** Error carrying an i18n descriptor, so the UI can show it in the current language. */
export class AppError extends Error {
  constructor(key, params) {
    super(key);
    this.name = 'AppError';
    this.i18n = { key, params };
  }
}

/** True for failures caused by the network (offline, server unreachable) — not for permission or query errors. */
export function isNetworkError(err) {
  return !navigator.onLine || err?.code === 'unavailable' || err?.code === 'deadline-exceeded' || err?.name === 'OfflineError';
}
