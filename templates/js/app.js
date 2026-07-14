/**
 * {{APP_NAME}} — built with Lensmyth.
 *
 * Adding a screen is two steps:
 *   1. npm run new:screen -- <id> "Title"     (creates screens/<id>.js)
 *   2. import it below and add it to the SCREENS list
 */
import { createApp } from 'lensmyth';

import home from './screens/home.js';
import about from './screens/about.js';

const SCREENS = [home, about];

const app = createApp({ root: '#app' });
SCREENS.forEach((screen) => app.screen(screen));
app.start('home');
