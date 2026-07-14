import { header, card, menu, hint, el } from '../../../src/ui/components.js';

const clockEl = el('p', { class: 'clock', text: '--:--' });
let timer;

function tick() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  clockEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** Root screen — no back control is injected here. */
export default {
  id: 'home',
  title: 'HUD',
  root: true,

  render({ el: screen, navigate }) {
    screen.append(
      header('HUD', clockEl),
      menu(
        card({ glyph: '◷', label: 'Clock', sub: 'Full-screen time', onSelect: () => navigate('clock') }),
        card({ glyph: '✦', label: 'Compass', sub: 'Live heading', onSelect: () => navigate('compass') }),
        card({ glyph: '◉', label: 'Location', sub: 'GPS coordinates', onSelect: () => navigate('location') }),
        card({ glyph: 'ⓘ', label: 'About', sub: 'Gestures & info', onSelect: () => navigate('about') }),
      ),
      hint('Swipe to move · Pinch to select'),
    );
  },

  onEnter() {
    tick();
    timer = setInterval(tick, 1000);
  },

  onExit() {
    clearInterval(timer);
  },
};
