import { center, hint, el } from 'lensmyth/ui/components.js';
import type { ScreenDef } from 'lensmyth';

const about: ScreenDef = {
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
          text: 'The hardware back press is reserved by the system — it opens the web-app menu (Resume / Restart) and never reaches the app. Always navigate back with the ‹ Back pill.',
        }),
      ),
      hint('Swipe up to ‹ Back · Pinch to select'),
    );
  },
};

export default about;
