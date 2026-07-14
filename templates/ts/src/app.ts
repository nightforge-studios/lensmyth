/**
 * {{APP_NAME}} — built with Lensmyth, in TypeScript.
 *
 * Adding a screen is two steps:
 *   1. npm run new:screen -- <id> "Title"     (creates src/screens/<id>.ts)
 *   2. import it below and add it to the SCREENS list
 *
 * Note the `.js` extensions on relative imports: TypeScript resolves them to
 * the `.ts` sources, and the emitted code needs them to load in the browser.
 */
import { createApp } from 'lensmyth';

import home from './screens/home.js';
import about from './screens/about.js';

const SCREENS = [home, about];

const app = createApp({ root: '#app' });
SCREENS.forEach((screen) => app.screen(screen));
app.start('home');
