#!/usr/bin/env node
/*
 * lensmyth — the Lensmyth CLI.
 *
 *   lensmyth create <dir> [--ts]             scaffold a new glasses web app
 *   lensmyth screen <id> ["Title"]           scaffold a screen module (.ts auto-detected)
 *   lensmyth vendor                          re-sync vendor/lensmyth from node_modules
 *   lensmyth dev [dir]                       serve an app (runs tsc --watch for TS apps)
 *   lensmyth build [dir]                     compile a TS app to browser ESM (js/)
 *
 * Run `lensmyth help` for options.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn, spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const PKG_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PKG = JSON.parse(fs.readFileSync(path.join(PKG_ROOT, 'package.json'), 'utf8'));
const VENDOR_DIR = 'vendor/lensmyth';

const HELP = `lensmyth ${PKG.version} — build web apps for Meta Ray-Ban Display

Usage:
  lensmyth create <dir> [--ts] [--force]
      Scaffold a new glasses app: import-mapped SDK (vendored, zero-build),
      home + about screens, dev server wiring. --ts scaffolds a TypeScript
      app (src/*.ts compiled to browser ESM in js/ — still no bundler).

  lensmyth screen <id> ["Title"] [--dir <path>] [--sdk <prefix>] [--ts] [--force]
      Scaffold a screen module (default --dir ./screens, --sdk lensmyth).
      Emits .ts (typed with ScreenDef) when --ts is passed or a tsconfig.json
      is present in the current directory.

  lensmyth vendor [dir]
      Copy the installed lensmyth SDK into <dir>/${VENDOR_DIR} (default: cwd).
      Run after \`npm update lensmyth\`.

  lensmyth dev [dir] [--port <n>] [--host <addr>]
      Static dev server for an app (default: cwd, 127.0.0.1:4201).
      If the app has a tsconfig.json, also runs \`tsc --watch\`.

  lensmyth build [dir]
      One-shot TypeScript compile (tsc -p <dir>). No-op for plain-JS apps.

  lensmyth help | --version
`;

function fail(msg) {
  console.error(`lensmyth: ${msg}`);
  process.exit(1);
}

/** Path to the app's own tsc binary, or null if typescript isn't installed. */
function findTsc(appDir) {
  const bin = path.join(
    appDir, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc',
  );
  return fs.existsSync(bin) ? bin : null;
}

/** Copy this package's browser SDK (src/) into an app as vendor files. */
function vendorInto(appDir) {
  // Prefer the app's own installed copy (tracks its package.json version);
  // fall back to the running CLI's package (e.g. during `create` via npx).
  let sdkRoot = PKG_ROOT;
  try {
    const req = createRequire(path.join(appDir, 'noop.js'));
    sdkRoot = path.dirname(req.resolve('lensmyth/package.json'));
  } catch { /* not installed locally yet — use self */ }

  const src = path.join(sdkRoot, 'src');
  const dest = path.join(appDir, VENDOR_DIR);
  const version = JSON.parse(fs.readFileSync(path.join(sdkRoot, 'package.json'), 'utf8')).version;

  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'VERSION'), `${version}\n`);
  return version;
}

/** Replace {{APP_NAME}} in every text file under dir. */
function stampAppName(dir, name) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath ?? entry.path, entry.name);
    if (!/\.(html|js|ts|css|json|md)$/.test(entry.name)) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('{{APP_NAME}}')) {
      fs.writeFileSync(file, text.replaceAll('{{APP_NAME}}', name));
    }
  }
}

function cmdCreate(rest) {
  const { values, positionals } = parseArgs({
    args: rest,
    options: {
      ts: { type: 'boolean', default: false },
      typescript: { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });
  const useTs = values.ts || values.typescript;
  const dir = positionals[0];
  if (!dir) fail('usage: lensmyth create <dir> [--ts]');
  const appDir = path.resolve(process.cwd(), dir);
  const name = path.basename(appDir);
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(name)) {
    fail(`"${name}" is not a valid package name (lowercase letters, digits, . _ -)`);
  }
  if (fs.existsSync(appDir) && fs.readdirSync(appDir).length && !values.force) {
    fail(`${dir} exists and is not empty (pass --force to scaffold anyway)`);
  }

  // Shared assets first, then the variant on top.
  fs.cpSync(path.join(PKG_ROOT, 'templates/shared'), appDir, { recursive: true });
  fs.cpSync(path.join(PKG_ROOT, useTs ? 'templates/ts' : 'templates/js'), appDir, { recursive: true });
  // npm strips .gitignore from published packages, so the template ships _gitignore.
  fs.renameSync(path.join(appDir, '_gitignore'), path.join(appDir, '.gitignore'));
  stampAppName(appDir, name);

  // Pin the app's dependency to the CLI's own version line.
  const pkgFile = path.join(appDir, 'package.json');
  const appPkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  appPkg.dependencies['lensmyth'] = `^${PKG.version}`;
  fs.writeFileSync(pkgFile, `${JSON.stringify(appPkg, null, 2)}\n`);

  const version = vendorInto(appDir);

  console.log(`created ${name} (${useTs ? 'TypeScript' : 'JavaScript'}, lensmyth ${version} vendored)\n`);
  console.log('next steps:');
  console.log(`  cd ${dir}`);
  console.log('  npm install        # lensmyth CLI for scripts' + (useTs ? ' + typescript' : ''));
  console.log(`  npm run dev        # ${useTs ? 'tsc --watch + ' : ''}http://127.0.0.1:4201 — drive with arrows/Enter`);
  console.log('\nadd screens with:  npm run new:screen -- <id> "Title"');
}

function cmdScreen(rest) {
  const { values, positionals } = parseArgs({
    args: rest,
    options: {
      dir: { type: 'string', default: 'screens' },
      sdk: { type: 'string', default: 'lensmyth' },
      ts: { type: 'boolean', default: false },
      force: { type: 'boolean', default: false },
    },
    allowPositionals: true,
  });
  const id = positionals[0];
  const title = positionals[1] ?? (id ? id[0].toUpperCase() + id.slice(1) : '');
  if (!id || !/^[a-z][a-z0-9-]*$/.test(id)) {
    fail('usage: lensmyth screen <id> ["Title"] — <id> must be kebab-case');
  }

  const useTs = values.ts || fs.existsSync(path.resolve(process.cwd(), 'tsconfig.json'));
  const ext = useTs ? 'ts' : 'js';
  const outDir = path.resolve(process.cwd(), values.dir);
  const outFile = path.join(outDir, `${id}.${ext}`);
  if (fs.existsSync(outFile) && !values.force) {
    fail(`refusing to overwrite ${outFile} (pass --force to replace)`);
  }

  const importName = id.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  const lifecycle = `
  render({ el: screen, navigate }) {
    screen.append(
      center(
        el('h2', { text: '${title}' }),
        el('p', { class: 'dim', text: 'New screen — build me!' }),
      ),
      hint('Pinch to go back'),
    );
  },

  onEnter() {},
  onExit() {},`;

  const docblock = `/**
 * ${title} screen.
 *
 * Lifecycle: render() runs once at registration; onEnter/onExit run every
 * time the screen shows/hides — start intervals and sensor watchers in
 * onEnter and always stop them in onExit. A focusable ‹ Back control is
 * injected automatically (this screen is non-root).
 */`;

  const options = `  // focusStrategy: 'spatial',   // for grid layouts (default is 'linear')
  // back: false,                // opt out of the injected ‹ Back control
  // onInput(evt) { return true } // consume raw input (games, custom widgets)`;

  const template = useTs
    ? `import { center, hint, el } from '${values.sdk}/ui/components.js';
import type { ScreenDef } from '${values.sdk}';

${docblock}
const ${importName}: ScreenDef = {
  id: '${id}',
  title: '${title}',
${options}
${lifecycle}
};

export default ${importName};
`
    : `import { center, hint, el } from '${values.sdk}/ui/components.js';

${docblock}
export default {
  id: '${id}',
  title: '${title}',
${options}
${lifecycle}
};
`;

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outFile, template);

  console.log(`created ${path.relative(process.cwd(), outFile)}`);
  console.log('\nwire it into your app entry point:');
  console.log(`  import ${importName} from './screens/${id}.js';`);
  console.log(`  app.screen(${importName});   // or add to your SCREENS list`);
}

function cmdVendor(rest) {
  const appDir = path.resolve(process.cwd(), rest[0] ?? '.');
  if (!fs.existsSync(path.join(appDir, 'index.html'))) {
    fail(`${appDir} does not look like an app (no index.html)`);
  }
  const version = vendorInto(appDir);
  console.log(`vendored lensmyth ${version} -> ${path.join(rest[0] ?? '.', VENDOR_DIR)}`);
}

function cmdBuild(rest) {
  const appDir = path.resolve(process.cwd(), rest[0] ?? '.');
  if (!fs.existsSync(path.join(appDir, 'tsconfig.json'))) {
    console.log('nothing to build — plain-JS app (no tsconfig.json)');
    return;
  }
  const tsc = findTsc(appDir);
  if (!tsc) fail('tsconfig.json found but typescript is not installed — run: npm install');
  const { status } = spawnSync(tsc, ['-p', appDir], { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
  console.log('build complete → js/');
}

async function cmdDev(rest) {
  const { values, positionals } = parseArgs({
    args: rest,
    options: {
      port: { type: 'string', short: 'p', default: '4201' },
      host: { type: 'string', short: 'H', default: '127.0.0.1' },
    },
    allowPositionals: true,
  });
  const root = path.resolve(process.cwd(), positionals[0] ?? '.');
  if (!fs.existsSync(path.join(root, 'index.html'))) {
    fail(`${root} has no index.html to serve`);
  }

  // TypeScript app? Keep js/ fresh while serving.
  if (fs.existsSync(path.join(root, 'tsconfig.json'))) {
    const tsc = findTsc(root);
    if (tsc) {
      const watcher = spawn(tsc, ['-p', root, '--watch', '--preserveWatchOutput'], {
        stdio: 'inherit',
      });
      process.on('exit', () => watcher.kill());
    } else {
      console.warn('[lensmyth] tsconfig.json found but typescript is not installed — serving existing js/ only (run: npm install)');
    }
  }

  const { startStaticServer } = await import('../lib/serve.mjs');
  startStaticServer({ root, host: values.host, port: parseInt(values.port, 10) });
}

const [command, ...rest] = process.argv.slice(2);
switch (command) {
  case 'create': cmdCreate(rest); break;
  case 'screen': cmdScreen(rest); break;
  case 'vendor': cmdVendor(rest); break;
  case 'build': cmdBuild(rest); break;
  case 'dev': await cmdDev(rest); break;
  case '--version': case '-v': console.log(PKG.version); break;
  case 'help': case '--help': case '-h': case undefined: console.log(HELP); break;
  default: fail(`unknown command "${command}" — try: lensmyth help`);
}
