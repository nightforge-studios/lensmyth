import { startCompass } from '../../../src/sensors/orientation.js';
import { center, hint, button, el } from '../../../src/ui/components.js';

const needle = el('div', { class: 'compass-needle', text: '▲' });
const readout = el('p', { class: 'readout', text: 'Heading —' });
let stopWatching = null;

function onHeading(heading) {
  if (heading == null) {
    readout.textContent = 'Heading unavailable';
    return;
  }
  needle.style.transform = `rotate(${heading}deg)`;
  readout.textContent = `Heading ${Math.round(heading)}°`;
}

// Permission APIs must be called from a user gesture, so the compass starts
// from this button's select — not from onEnter.
const enableBtn = button('Enable compass', async () => {
  readout.textContent = 'Requesting…';
  try {
    stopWatching?.(); // re-press restarts cleanly
    stopWatching = await startCompass(onHeading);
    readout.textContent = 'Listening…';
  } catch {
    readout.textContent = 'Permission denied';
  }
}, { autofocus: true });

const dial = el(
  'div',
  { class: 'compass-dial' },
  el(
    'div',
    { class: 'compass-ring' },
    el('span', { class: 'tick n', text: 'N' }),
    el('span', { class: 'tick e', text: 'E' }),
    el('span', { class: 'tick s', text: 'S' }),
    el('span', { class: 'tick w', text: 'W' }),
  ),
  needle,
);

export default {
  id: 'compass',
  title: 'Compass',

  render({ el: screen }) {
    screen.append(center(dial, readout, enableBtn), hint('Swipe up to ‹ Back · Pinch to select'));
  },

  onExit() {
    stopWatching?.();
    stopWatching = null;
    readout.textContent = 'Heading —';
  },
};
