import { center, hint, el } from '../../../src/ui/components.js';

const time = el('p', { class: 'big-clock', text: '--:--' });
const date = el('p', { class: 'date', text: '—' });
let timer;

function tick() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  time.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  date.textContent = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * No content focusables here, so the injected ‹ Back control receives focus
 * automatically — a single pinch leaves the screen.
 */
export default {
  id: 'clock',
  title: 'Clock',

  render({ el: screen }) {
    screen.append(center(time, date), hint('Pinch to go back'));
  },

  onEnter() {
    tick();
    timer = setInterval(tick, 1000);
  },

  onExit() {
    clearInterval(timer);
  },
};
