/**
 * Minimal event emitter. Every subscription returns an unsubscribe function,
 * so consumers never need to keep a reference to the handler.
 */
export function createEmitter() {
  /** @type {Map<string, Set<Function>>} */
  const listeners = new Map();

  return {
    /**
     * @param {string} type
     * @param {Function} fn
     * @returns {() => void} unsubscribe
     */
    on(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
      return () => this.off(type, fn);
    },

    off(type, fn) {
      listeners.get(type)?.delete(fn);
    },

    emit(type, payload) {
      listeners.get(type)?.forEach((fn) => fn(payload));
    },

    clear() {
      listeners.clear();
    },
  };
}
