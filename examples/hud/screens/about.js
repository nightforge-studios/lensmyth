import { createStore } from '../../../src/core/storage.js';
import { center, hint, el } from '../../../src/ui/components.js';

const store = createStore('hud');
const launches = store.update('launches', (n) => (n ?? 0) + 1, 0);

export default {
  id: 'about',
  title: 'About',

  render({ el: screen }) {
    screen.append(
      center(
        el('h2', { text: 'Gestures' }),
        el(
          'ul',
          { class: 'legend' },
          el('li', {}, el('b', { text: 'Swipe ↑ ↓ ← →' }), ' Move focus'),
          el('li', {}, el('b', { text: 'Pinch / tap' }), ' Select'),
          el('li', {}, el('b', { text: '‹ Back button' }), ' Previous screen'),
        ),
        el('p', {
          class: 'dim note',
          text: 'The hardware back press is reserved by the system — it opens the web-app menu (Resume / Restart) and never reaches the app.',
        }),
        el('p', { class: 'dim', text: `Opened ${launches} ${launches === 1 ? 'time' : 'times'}` }),
      ),
      hint('Swipe up to ‹ Back · Pinch to select'),
    );
  },
};
