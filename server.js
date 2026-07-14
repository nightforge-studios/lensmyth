/*
 * Repo demo server — serves this repository (demo app at /examples/hud/)
 * on a loopback port, ready to sit behind an HTTPS reverse proxy / tunnel.
 * PM2 runs this in fork mode (see ecosystem.config.cjs).
 *
 * For serving a generated app, use `npx lensmyth dev` instead.
 * Configure via env: HOST (default 127.0.0.1), PORT (default 4201).
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer } from './lib/serve.mjs';

startStaticServer({
  root: path.dirname(fileURLToPath(import.meta.url)),
  home: '/examples/hud/',
  host: process.env.HOST || '127.0.0.1',
  port: parseInt(process.env.PORT, 10) || 4201,
});
