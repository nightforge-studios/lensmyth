import { createEmitter } from './events.js';

/**
 * How Meta Ray-Ban Display gestures reach a web app.
 *
 * The Neural Band (EMG) and frame captouch are delivered as plain keyboard
 * events — there is no cursor and no touch:
 *
 *   Swipe up/down/left/right  ->  ArrowUp / ArrowDown / ArrowLeft / ArrowRight
 *   Tap / pinch               ->  Enter
 *
 * IMPORTANT (verified on device): the "back" middle-finger press is RESERVED
 * BY THE SYSTEM — it opens the web-app menu (Resume / Restart) and never
 * reaches the page. Apps must provide their own in-app back control (the
 * router injects one). We still map Escape -> 'back' defensively in case a
 * future firmware forwards it; nothing breaks if it never fires.
 */
export const KEYMAP = Object.freeze({
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'select',
  Escape: 'back', // defensive only — see note above
});

/**
 * Normalizes keydown events into semantic input actions.
 *
 * Emits:
 *   'action'          every mapped action  ({ action, key, originalEvent })
 *   'up'|'down'|...   the specific action, same payload
 *
 * @param {EventTarget} [target=document]
 */
export function createInput(target = document) {
  const emitter = createEmitter();

  function onKeydown(e) {
    const action = KEYMAP[e.key];
    if (!action) return;
    // Held-gesture repeats make sense for movement, not for select/back.
    if (e.repeat && (action === 'select' || action === 'back')) return;

    e.preventDefault();
    const evt = { action, key: e.key, originalEvent: e };
    emitter.emit('action', evt);
    emitter.emit(action, evt);
  }

  target.addEventListener('keydown', onKeydown);

  return {
    on: emitter.on.bind(emitter),
    off: emitter.off.bind(emitter),
    destroy() {
      target.removeEventListener('keydown', onKeydown);
      emitter.clear();
    },
  };
}
