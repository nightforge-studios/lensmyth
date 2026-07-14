/**
 * Pure navigation history stack — no DOM, fully unit-testable.
 * The router owns one of these; screens never touch it directly.
 */
export function createHistory(initial = null) {
  /** @type {string[]} */
  let stack = initial == null ? [] : [initial];

  return {
    /** Replace the whole history with a single root entry. */
    reset(id) {
      stack = [id];
    },

    push(id) {
      stack.push(id);
    },

    /**
     * Pop one entry (never below the root).
     * @returns {string|null} the new current entry
     */
    back() {
      if (stack.length > 1) stack.pop();
      return this.current();
    },

    current() {
      return stack.length ? stack[stack.length - 1] : null;
    },

    canBack() {
      return stack.length > 1;
    },

    /** @returns {string[]} a defensive copy */
    entries() {
      return [...stack];
    },
  };
}
