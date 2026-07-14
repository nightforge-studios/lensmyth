import { createEmitter } from './events.js';
import { createHistory } from './history.js';

/**
 * @typedef {object} ScreenCtx
 * @property {HTMLElement} el          the screen's <section> element
 * @property {(id: string, params?: object) => void} navigate
 * @property {() => boolean} back
 * @property {object} [params]         passed via navigate(id, params)
 * @property {boolean} [resumed]       true when arriving via back()
 */

/**
 * @typedef {object} ScreenDef
 * @property {string} id                       required, unique
 * @property {string} [title]                  shown next to the injected back control
 * @property {boolean} [root]                  root screens get no back control
 * @property {boolean} [back]                  false opts OUT of the injected back control
 * @property {string} [backLabel]              per-screen override of the back label
 * @property {'linear'|'spatial'} [focusStrategy]
 * @property {(ctx: ScreenCtx) => void} [render]   called ONCE at registration — build DOM
 * @property {(ctx: ScreenCtx) => void} [onEnter]  every time the screen becomes visible
 * @property {(ctx: ScreenCtx) => void} [onExit]   every time it stops being visible
 * @property {(evt: {action: string, key: string, originalEvent: KeyboardEvent}, ctx: ScreenCtx) => boolean|void} [onInput]
 *                                             raw input hook; return true to consume
 */

/**
 * Screen router for a 600×600 single-view app. Screens are registered as
 * plain {@link ScreenDef} objects.
 *
 * WHY THE INJECTED BACK CONTROL EXISTS (verified on device): the hardware
 * back gesture is reserved by the system — it opens the web-app menu
 * (Resume / Restart) and never reaches the page. The only reliable way back
 * is an in-app focusable the wearer swipes to and pinches, so every non-root
 * screen gets one automatically. It is skipped for initial focus but is one
 * swipe-up away, and `focusFirst` falls back to it on screens with no other
 * focusables (e.g. a full-screen clock).
 *
 * @param {object} options
 * @param {HTMLElement} options.container
 * @param {ReturnType<import('./focus.js').createFocusManager>} options.focus
 * @param {string} [options.backLabel]
 */
export function createRouter({ container, focus, backLabel = '‹ Back' }) {
  const screens = new Map(); // id -> { def, el, lastFocus }
  const history = createHistory();
  const emitter = createEmitter();
  let activeId = null;

  function ctxFor(rec, extra = {}) {
    return { el: rec.el, navigate, back, ...extra };
  }

  function injectBackControl(rec) {
    const chrome = document.createElement('header');
    chrome.className = 'screen-chrome';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'focusable back-btn';
    btn.tabIndex = 0;
    btn.dataset.back = '';
    btn.setAttribute('aria-label', 'Back');
    btn.textContent = rec.def.backLabel ?? backLabel;
    btn.addEventListener('click', () => back());
    chrome.append(btn);

    if (rec.def.title) {
      const title = document.createElement('span');
      title.className = 'screen-title';
      title.textContent = rec.def.title;
      chrome.append(title);
    }
    rec.el.prepend(chrome);
  }

  /**
   * Register a screen definition.
   * @param {ScreenDef} def
   */
  function register(def) {
    if (!def?.id) throw new Error('router: screen definition needs an id');
    if (screens.has(def.id)) throw new Error(`router: screen "${def.id}" already registered`);

    const el = document.createElement('section');
    el.className = 'screen';
    el.id = def.id;
    el.tabIndex = -1; // fallback focus anchor
    el.setAttribute('aria-hidden', 'true');

    const rec = { def, el, lastFocus: null };
    def.render?.(ctxFor(rec, { params: {}, resumed: false }));
    if (!def.root && def.back !== false) injectBackControl(rec);

    container.append(el);
    screens.set(def.id, rec);
    return rec;
  }

  /** Hide the active screen, show `id`, run lifecycle, place focus. */
  function activate(id, params = {}, resumed = false) {
    const next = screens.get(id);
    if (!next) throw new Error(`router: unknown screen "${id}"`);

    const prev = activeId ? screens.get(activeId) : null;
    if (prev) {
      prev.lastFocus =
        document.activeElement && prev.el.contains(document.activeElement)
          ? document.activeElement
          : null;
      prev.def.onExit?.(ctxFor(prev));
      prev.el.classList.remove('active');
      prev.el.setAttribute('aria-hidden', 'true');
    }

    next.el.classList.add('active');
    next.el.setAttribute('aria-hidden', 'false');
    activeId = id;
    next.def.onEnter?.(ctxFor(next, { params, resumed }));

    // Returning to a screen restores where you were; first visits start fresh.
    const remembered =
      resumed &&
      next.lastFocus &&
      next.el.contains(next.lastFocus) &&
      next.lastFocus.offsetParent !== null
        ? next.lastFocus
        : null;
    if (remembered) remembered.focus();
    else focus.focusFirst(next.el);

    emitter.emit('change', { id, params, resumed });
  }

  /**
   * Show `id` as the root screen (resets history).
   * @param {string} id
   * @param {object} [params]
   */
  function start(id, params = {}) {
    history.reset(id);
    activate(id, params, false);
  }

  /**
   * Push `id` onto the history and show it.
   * @param {string} id
   * @param {object} [params]
   */
  function navigate(id, params = {}) {
    if (id === activeId) return;
    history.push(id);
    activate(id, params, false);
  }

  /** @returns {boolean} true if navigation happened */
  function back() {
    if (!history.canBack()) return false;
    activate(history.back(), {}, true);
    return true;
  }

  /** @returns {{def: ScreenDef, el: HTMLElement, lastFocus: Element|null}|null} */
  function current() {
    return activeId ? screens.get(activeId) : null;
  }

  return { register, start, navigate, back, current, on: emitter.on.bind(emitter), history };
}
