import { header, card, menu, hint } from 'lensmyth/ui/components.js';
import type { ScreenDef } from 'lensmyth';

/** Root screen — no back control is injected here. */
const home: ScreenDef = {
  id: 'home',
  title: '{{APP_NAME}}',
  root: true,

  render({ el: screen, navigate }) {
    screen.append(
      header('{{APP_NAME}}'),
      menu(
        card({
          glyph: '✦',
          label: 'Hello, glasses',
          sub: 'Your first card — make it do something',
          onSelect: () => navigate('about'),
        }),
        card({
          glyph: 'ⓘ',
          label: 'About',
          sub: 'Gestures & how input works',
          onSelect: () => navigate('about'),
        }),
      ),
      hint('Swipe to move · Pinch to select'),
    );
  },
};

export default home;
