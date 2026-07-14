/**
 * Lensmyth — build web apps for Meta Ray-Ban Display glasses.
 *
 * The one-stop entry point: `createApp()` wires input, focus, and routing
 * together; everything else re-exported here is usable à la carte.
 *
 *   import { createApp } from 'lensmyth';
 *
 *   const app = createApp({ root: '#app' });
 *   app.screen({ id: 'home', root: true, render({ el, navigate }) { ... } });
 *   app.screen({ id: 'detail', title: 'Detail', render({ el }) { ... } });
 *   app.start('home');
 */

import { createInput, KEYMAP } from './core/input.js';
import { createFocusManager } from './core/focus.js';
import { createRouter } from './core/router.js';

/**
 * @param {object} [options]
 * @param {string|Element} [options.root='#app']    container selector or node
 * @param {string} [options.backLabel='‹ Back']     default injected back label
 * @param {string} [options.selector='.focusable']  what counts as focusable
 */
export function createApp({ root = '#app', backLabel = '‹ Back', selector } = {}) {
  const container = typeof root === 'string' ? document.querySelector(root) : root;
  if (!container) throw new Error(`createApp: container "${root}" not found`);
  container.classList.add('lensmyth-app');

  const focus = createFocusManager({ selector });
  const router = createRouter({ container, focus, backLabel });
  const input = createInput(document);

  // Input pipeline: the active screen's onInput gets first refusal (games,
  // custom widgets); unconsumed actions fall through to focus/back defaults.
  input.on('action', (evt) => {
    const current = router.current();
    if (!current) return;

    const ctx = { el: current.el, navigate: router.navigate, back: router.back };
    if (current.def.onInput?.(evt, ctx) === true) return;

    if (evt.action === 'select') focus.activate();
    else if (evt.action === 'back') router.back(); // defensive; see input.js
    else focus.move(evt.action, current.el, current.def.focusStrategy);
  });

  const app = {
    /**
     * Register a screen definition. Chainable.
     * @param {import('./core/router.js').ScreenDef} def
     */
    screen(def) {
      router.register(def);
      return app;
    },
    start: router.start,
    navigate: router.navigate,
    back: router.back,
    /** Definition of the active screen, or null. */
    current: () => router.current()?.def ?? null,
    /** Subscribe to router events: on('change', ({id, params, resumed}) => {}) */
    on: router.on,
    focus,
    destroy: () => input.destroy(),
  };
  return app;
}

/**
 * Re-exported types (for TypeScript consumers):
 * @typedef {import('./core/router.js').ScreenDef} ScreenDef
 * @typedef {import('./core/router.js').ScreenCtx} ScreenCtx
 */

export { KEYMAP } from './core/input.js';
export { createInput } from './core/input.js';
export { createFocusManager, pickSpatial } from './core/focus.js';
export { createRouter } from './core/router.js';
export { createHistory } from './core/history.js';
export { createEmitter } from './core/events.js';
export { createStore, memoryBackend } from './core/storage.js';
export { requestOrientationPermission, watchHeading, startCompass } from './sensors/orientation.js';
export { getPosition, watchPosition } from './sensors/geolocation.js';
export * as components from './ui/components.js';
