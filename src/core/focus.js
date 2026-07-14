/**
 * Roving focus for a cursor-less, D-pad-only UI.
 *
 * Anything carrying the focusable selector (default `.focusable`) with
 * `tabindex="0"` participates. Two movement strategies:
 *
 *   'linear'   (default) DOM order; up/left = previous, down/right = next,
 *              wrapping at the ends. Right for single-column layouts.
 *   'spatial'  geometric nearest-neighbor in the swiped direction. Right for
 *              grids and 2D layouts (set per screen via `focusStrategy`).
 */

/** Direction -> step for the linear strategy. */
const LINEAR_STEP = { up: -1, left: -1, down: 1, right: 1 };

/**
 * Pure spatial chooser (exported for unit tests).
 * @param {DOMRectReadOnly|{left:number,top:number,width:number,height:number}} from
 * @param {Array<{rect: {left:number,top:number,width:number,height:number}}>} items
 * @param {'up'|'down'|'left'|'right'} dir
 * @returns the best item, or null if nothing lies in that direction
 */
export function pickSpatial(from, items, dir) {
  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;

  let best = null;
  let bestScore = Infinity;
  for (const item of items) {
    const r = item.rect;
    const dx = r.left + r.width / 2 - cx;
    const dy = r.top + r.height / 2 - cy;

    let primary; // distance along the swipe axis (must be positive = "ahead")
    let ortho;   // drift off-axis (penalized so straight-ahead wins)
    if (dir === 'up') { primary = -dy; ortho = Math.abs(dx); }
    else if (dir === 'down') { primary = dy; ortho = Math.abs(dx); }
    else if (dir === 'left') { primary = -dx; ortho = Math.abs(dy); }
    else { primary = dx; ortho = Math.abs(dy); }

    if (primary <= 0) continue; // not in that direction
    const score = primary + ortho * 2;
    if (score < bestScore) { bestScore = score; best = item; }
  }
  return best;
}

/**
 * @param {object} [options]
 * @param {string} [options.selector='.focusable']
 */
export function createFocusManager({ selector = '.focusable' } = {}) {
  /**
   * Visible, enabled focusables inside `scope`, in DOM order.
   * @param {Element} scope
   * @returns {HTMLElement[]}
   */
  function candidates(scope) {
    return [...scope.querySelectorAll(selector)].filter(
      (el) => !el.disabled && el.tabIndex >= 0 && el.offsetParent !== null,
    );
  }

  /**
   * Initial focus for a screen: `[data-autofocus]` wins, then the first
   * non-back element, then the injected back control, then the screen itself
   * (screens carry tabindex="-1" as a fallback anchor).
   * @param {HTMLElement} scope
   * @returns {HTMLElement}
   */
  function focusFirst(scope) {
    const all = candidates(scope);
    const target =
      all.find((el) => el.hasAttribute('data-autofocus')) ??
      all.find((el) => !el.hasAttribute('data-back')) ??
      all[0] ??
      scope;
    target.focus();
    return target;
  }

  /**
   * Move focus within `scope` in `dir` using `strategy`.
   * @param {'up'|'down'|'left'|'right'} dir
   * @param {HTMLElement} scope
   * @param {'linear'|'spatial'} [strategy]
   */
  function move(dir, scope, strategy = 'linear') {
    const all = candidates(scope);
    if (!all.length) return;

    const current = document.activeElement;
    if (!all.includes(current)) { focusFirst(scope); return; }

    if (strategy === 'spatial') {
      const items = all
        .filter((el) => el !== current)
        .map((el) => ({ el, rect: el.getBoundingClientRect() }));
      pickSpatial(current.getBoundingClientRect(), items, dir)?.el.focus();
      return; // no wrap in spatial mode — staying put is the honest answer
    }

    const i = all.indexOf(current);
    const next = all[(i + LINEAR_STEP[dir] + all.length) % all.length];
    next.focus();
  }

  /** Activate ("pinch") the focused element: brief pressed state + click. */
  function activate() {
    const el = document.activeElement;
    if (!el || !el.matches?.(selector)) return false;
    el.classList.add('pressed');
    setTimeout(() => el.classList.remove('pressed'), 130);
    el.click();
    return true;
  }

  return { candidates, focusFirst, move, activate };
}
