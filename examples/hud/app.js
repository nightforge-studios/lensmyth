/**
 * HUD — example app for Lensmyth.
 *
 * Adding a screen is two steps:
 *   1. create screens/<id>.js exporting a screen definition
 *      (scaffold one with:  npm run new:screen -- <id> "Title")
 *   2. import it below and add it to the SCREENS list
 */
import { createApp } from '../../src/index.js';

import home from './screens/home.js';
import clock from './screens/clock.js';
import compass from './screens/compass.js';
import location from './screens/location.js';
import about from './screens/about.js';

const SCREENS = [home, clock, compass, location, about];

const app = createApp({ root: '#app' });
SCREENS.forEach((screen) => app.screen(screen));
app.start('home');
