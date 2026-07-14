/**
 * Namespaced, JSON-serialized, quota-safe wrapper over localStorage.
 * Web apps on the glasses get ~5MB of localStorage/sessionStorage.
 *
 * The backend is injectable (anything with getItem/setItem/removeItem), which
 * keeps this unit-testable in Node and lets apps swap in sessionStorage.
 */

/** In-memory backend with the localStorage contract (tests, SSR, fallback). */
export function memoryBackend() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
}

/**
 * @param {string} namespace  key prefix, e.g. 'hud' -> 'hud:launches'
 * @param {{getItem:Function,setItem:Function,removeItem:Function}} [backend]
 */
export function createStore(namespace, backend) {
  const be =
    backend ??
    (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : memoryBackend());
  const key = (k) => `${namespace}:${k}`;

  return {
    /** Read a value; returns `fallback` on miss, corrupt JSON, or error. */
    get(k, fallback = null) {
      try {
        const raw = be.getItem(key(k));
        return raw == null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },

    /** Write a value. @returns {boolean} false if storage failed (quota etc.) */
    set(k, value) {
      try {
        be.setItem(key(k), JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },

    remove(k) {
      try { be.removeItem(key(k)); } catch { /* non-fatal */ }
    },

    /** Read-modify-write helper: `update('n', v => v + 1, 0)`. */
    update(k, fn, fallback = null) {
      const next = fn(this.get(k, fallback));
      this.set(k, next);
      return next;
    },
  };
}
