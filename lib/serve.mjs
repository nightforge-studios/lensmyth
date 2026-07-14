/**
 * Shared zero-dependency static server (Node core only).
 *
 * Used by both the repo demo (`server.js`) and the CLI (`lensmyth dev`). Hardened
 * for sitting behind a public HTTPS reverse proxy: path-traversal safe, hides
 * dotfiles (.git!), node_modules, and infra files.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

// Root-level infra files that must never be served (dotfiles and
// node_modules are handled separately, by path segment).
const BLOCK = new Set([
  'server.js', 'ecosystem.config.cjs',
  'package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
]);

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

function notFound(res) {
  send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, '404 Not Found');
}

function redirect(res, status, location) {
  send(res, status, { Location: location, 'Content-Type': 'text/plain; charset=utf-8' },
    `Redirecting to ${location}`);
}

function serveFile(req, res, filePath) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) return notFound(res);

    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    const headers = {
      'Content-Type': type,
      'Content-Length': stat.size,
      // Don't cache HTML (dev edits show immediately); revalidate assets.
      'Cache-Control': type.startsWith('text/html')
        ? 'no-cache'
        : 'public, max-age=0, must-revalidate',
    };

    if (req.method === 'HEAD') return send(res, 200, headers, null);

    res.writeHead(200, headers);
    fs.createReadStream(filePath)
      .on('error', () => { try { res.destroy(); } catch { /* already gone */ } })
      .pipe(res);
  });
}

/**
 * @param {object} options
 * @param {string} options.root          directory to serve
 * @param {string|null} [options.home]   redirect target for `/` (e.g. a demo
 *                                       path); null serves root/index.html
 * @returns {http.Server} not yet listening
 */
export function createStaticServer({ root, home = null }) {
  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return send(res, 405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' },
        '405 Method Not Allowed');
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      return send(res, 400, { 'Content-Type': 'text/plain; charset=utf-8' }, '400 Bad Request');
    }

    if (home && pathname === '/') return redirect(res, 302, home);

    // Confine to root — block traversal, dotfiles (.git!), node_modules, infra.
    const rel = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    const segments = rel.split(/[/\\]/).filter(Boolean);
    if (segments.some((s) => s.startsWith('.')) ||
        segments.includes('node_modules') ||
        (segments.length === 1 && BLOCK.has(segments[0]))) {
      return notFound(res);
    }

    const filePath = path.join(root, rel);
    if (filePath !== root && !filePath.startsWith(root + path.sep)) return notFound(res);

    if (pathname.endsWith('/')) {
      return serveFile(req, res, path.join(filePath, 'index.html'));
    }

    fs.stat(filePath, (err, stat) => {
      if (!err && stat.isDirectory()) {
        // ES-module relative imports need the trailing slash to resolve.
        return redirect(res, 301, `${pathname}/`);
      }
      serveFile(req, res, filePath);
    });
  });
}

/**
 * Listen + log + graceful shutdown (PM2 stop/reload drains in-flight requests).
 * @param {object} options  createStaticServer options plus host/port/label
 */
export function startStaticServer({ root, home = null, host = '127.0.0.1', port = 4201, label = 'lensmyth' }) {
  const server = createStaticServer({ root, home });

  server.on('error', (err) => {
    console.error(`[${label}] server error: ${err.message}`);
    process.exit(1); // let PM2 restart with backoff (e.g. on EADDRINUSE)
  });

  server.listen(port, host, () => {
    console.log(`[${label}] serving ${root}`);
    console.log(`[${label}] listening on http://${host}:${port}${home ?? '/'}`);
  });

  function shutdown(signal) {
    console.log(`[${label}] ${signal} received, closing…`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref(); // failsafe for hung keep-alives
  }
  ['SIGINT', 'SIGTERM'].forEach((sig) => process.on(sig, () => shutdown(sig)));

  return server;
}
