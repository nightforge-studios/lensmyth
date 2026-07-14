# Lensmyth — Documentation

Everything you need to build Meta Ray-Ban Display web apps with
[`lensmyth`](https://www.npmjs.com/package/lensmyth), by
[Nightforge Studios](https://nightforge.org). For the elevator pitch and
quick start, see the [README](README.md).

- [Platform primer](#platform-primer)
- [The back gesture does not reach your app](#-the-back-gesture-does-not-reach-your-app)
- [How apps consume the SDK](#how-apps-consume-the-sdk)
- [CLI reference](#cli-reference)
- [Screens](#screens)
- [Focus](#focus)
- [UI kit](#ui-kit)
- [Sensors & storage](#sensors--storage)
- [TypeScript](#typescript)
- [Example app](#example-app)
- [Testing on your glasses](#testing-on-your-glasses)
- [Production serving](#production-serving-pm2--reverse-proxy)
- [Developing the SDK itself](#developing-the-sdk-itself)

## Platform primer

The 90 seconds that save you a day. Meta opened the Ray-Ban Display to third-party
**Web Apps** (plain HTML/CSS/JS loaded from an HTTPS URL — no store, no build) in
May 2026. The runtime is unusual:

- **Display:** fixed **600×600** in the right lens. No scrolling (`overflow: hidden`).
- **Additive waveguide:** **black (`#000`) renders fully transparent** — the world shows
  through. Use dark gray (`#1C1E21`) for visible panels, bright colors for text.
- **Input:** the Neural Band (EMG) and frame captouch arrive as **keyboard events**:

  | Gesture | Key event | SDK action |
  |---|---|---|
  | Swipe ↑ ↓ ← → | `ArrowUp/Down/Left/Right` | move focus |
  | Tap / pinch | `Enter` | activate focused element |
  | Middle-finger press | **never delivered** | — see below |

- **APIs available to web apps:** geolocation, device orientation/motion,
  local/sessionStorage (~5MB). **Not available:** camera, microphone, text input,
  notifications.

Every page needs these tags (generated apps include them):

```html
<meta name="mrbd-web-app-capable" content="yes">
<meta name="description" content="What your app does">
<meta name="viewport" content="width=600, height=600, initial-scale=1.0, user-scalable=no">
<link rel="icon" type="image/png" href="./icon.png"> <!-- PNG ≥52×52, no SVG -->
```

## ⚠️ The back gesture does not reach your app

Verified on device: the hardware back press is **reserved by the system** — it opens the
web-app menu (Resume / Restart), and no `Escape` event reaches the page. **Your app must
provide its own way back.** Lensmyth handles this: the router injects a focusable **`‹ Back`**
pill onto every non-root screen. It's skipped for initial focus but is one swipe up away,
and on screens with no other focusables (a full-screen clock, say) it receives focus
automatically so a single pinch exits. The SDK still maps `Escape → back` defensively in
case future firmware forwards it; nothing depends on that.

## How apps consume the SDK

Generated apps import the SDK through a browser **import map** pointing at a **vendored
copy** in `vendor/lensmyth/`:

```js
import { createApp } from 'lensmyth';
import { el } from 'lensmyth/ui/components.js';
```

Vendoring (instead of a CDN or bundler) is deliberate: glasses web apps must be
self-contained static files on your own HTTPS origin — no build step, no third-party
origin to fail, and the <10-network-requests performance target stays easy. npm still
owns versioning: after `npm update lensmyth`, run `npm run vendor` to re-sync the
copy. Commit `vendor/` so every deploy is complete as-is.

Using a bundler instead (Vite etc.)? `npm i lensmyth` and import normally — the
package ships standard ESM with TypeScript declarations; skip the import map and vendor
folder entirely.

## CLI reference

| Command | What it does |
|---|---|
| `lensmyth create <dir> [--ts] [--force]` | Scaffold a new glasses app (template + vendored SDK) |
| `lensmyth screen <id> ["Title"] [--dir] [--sdk] [--ts] [--force]` | Scaffold a screen module (`.ts` auto-detected via tsconfig.json) |
| `lensmyth vendor [dir]` | Re-sync `vendor/lensmyth/` from the installed package |
| `lensmyth dev [dir] [-p port] [-H host]` | Static dev server; runs `tsc --watch` for TS apps |
| `lensmyth build [dir]` | One-shot TypeScript compile (no-op for JS apps) |

Inside a generated app these are wired as `npm run dev`, `npm run build`,
`npm run vendor`, and `npm run new:screen`.

## Screens

A screen is a plain object (`ScreenDef` — fully typed, IntelliSense included). Register
it, and the router owns its lifecycle:

```js
app.screen({
  id: 'compass',              // required, unique
  title: 'Compass',           // label next to the injected ‹ Back pill
  root: false,                // root screens get no back pill
  back: false,                // opt OUT of the injected back pill
  backLabel: '‹ Home',        // per-screen back label override
  focusStrategy: 'spatial',   // 'linear' (default, lists) | 'spatial' (grids)

  render(ctx) {},             // ONCE at registration — build your DOM here
  onEnter(ctx) {},            // every show — start intervals/watchers
  onExit(ctx) {},             // every hide — stop them
  onInput(evt, ctx) {},       // raw input hook — return true to consume
});
```

`ctx = { el, params, resumed, navigate, back }` — `el` is the screen's `<section>`,
`params` comes from `navigate(id, params)`, `resumed` is true when arriving via back.

Navigation: `app.start(id)`, `app.navigate(id, params)`, `app.back()`. Focus is restored
to where the wearer left it when they come back. Subscribe with
`app.on('change', ({ id, params, resumed }) => {})`.

`onInput` is the escape hatch for games and custom widgets — return `true` and the SDK's
default handling (focus movement, activation) is skipped for that event:

```js
onInput(evt) {
  if (evt.action === 'left' || evt.action === 'right') { paddle.move(evt.action); return true; }
}
```

## Focus

Anything with `class="focusable"` and `tabindex="0"` participates. The SDK's components
set both for you. Extras:

- `data-autofocus` — this element gets initial focus on its screen
- `'linear'` strategy: DOM order, up/left = previous, down/right = next, wraps
- `'spatial'` strategy: geometric nearest-neighbor in the swiped direction (grids)

Focus styling lives on `.focusable:focus` in the theme — override the CSS variables
(`--lens-accent` etc.) to re-skin.

## UI kit

```js
import { components } from 'lensmyth';
const { el, focusable, header, card, menu, button, center, hint } = components;

menu(
  card({ glyph: '✦', label: 'Compass', sub: 'Live heading', onSelect: () => navigate('compass') }),
);
button('Get location', onSelect, { autofocus: true });
focusable(el('div', { class: 'my-widget' }), onSelect); // make anything focusable
```

## Sensors & storage

```js
import { startCompass, getPosition, watchPosition, createStore } from 'lensmyth';

// Permission prompts MUST come from a user gesture — call these from onSelect.
const stop = await startCompass((heading) => { /* 0–360, null if unknown */ });
const pos  = await getPosition();               // one GPS fix
const store = createStore('my-app');            // namespaced localStorage
store.update('launches', (n) => (n ?? 0) + 1, 0);
```

Always stop watchers in `onExit` — the example's [compass screen](examples/hud/screens/compass.js)
shows the pattern.

## TypeScript

The package ships `.d.ts` declarations (generated from the JSDoc), so the whole API is
typed — including `ScreenDef`, so screen definitions get full IntelliSense and checking:

```ts
import { createApp } from 'lensmyth';
import type { ScreenDef } from 'lensmyth';

const home: ScreenDef = {
  id: 'home',
  root: true,
  focusStrategy: 'spatial',      // typo'd values are compile errors
  render({ el, navigate }) {},   // ctx params fully typed
};
```

`create --ts` scaffolds a TypeScript app that still **compiles down to a plain-JS static
web app** — no bundler:

- Sources live in `src/*.ts`; `tsc` transpiles them to browser-native ESM in `js/`
  (`target es2022`, `module nodenext`), which `index.html` loads directly.
- Bare `lensmyth` imports type-check against the package in `node_modules` and
  resolve at runtime via the import map → vendored SDK. Same file in both worlds.
- Relative imports use `.js` extensions (`./screens/home.js`) — TypeScript resolves them
  to the `.ts` sources; the emitted code needs them to load in the browser.
- `npm run dev` = `tsc --watch` + the dev server (auto-detected via `tsconfig.json`);
  `npm run build` = one-shot compile. Deploy the folder as-is — the glasses receive
  only plain JS.

## Example app

[`examples/hud/`](examples/hud/) is a four-screen dashboard (Clock, Compass, Location,
About) exercising every SDK feature — one module per screen. It imports the SDK by
relative path so the repo runs with zero setup:

```bash
npm run dev        # serves the repo at http://127.0.0.1:4201 → redirects to the demo
```

Drive it with the keyboard exactly like the glasses would: **arrows** = swipe,
**Enter** = pinch. Fake GPS/orientation via Chrome DevTools → More tools → **Sensors**.

## Testing on your glasses

1. **Host over HTTPS** (required): `npx vercel`, Netlify, Cloudflare Pages, or your own
   nginx in front of `npm run pm2:start` (serves 127.0.0.1:4201).
2. In the **Meta AI app** (glasses on firmware v125+, app v272+): **Device → Developer →
   Developer Mode** on.
3. **Developer Mode → Web Apps → Add** → paste your HTTPS URL (or scan a QR of it).
4. Launch from the glasses' app launcher (or "Hey Meta, open …").

Gotchas we hit so you don't have to:

- **Cloudflare Universal SSL only covers one subdomain label** — `app.example.com` works,
  `test.app.example.com` handshake-fails at the edge (`ERR_SSL_VERSION_OR_CIPHER_MISMATCH`).
  Use a one-label subdomain, grey-cloud the record, or buy Advanced Certificate Manager.
- **The hardware back press opens the system menu** — see
  [the warning above](#-the-back-gesture-does-not-reach-your-app).

## Production serving (PM2 + reverse proxy)

```bash
npm i -g pm2
npm run pm2:start      # fork-mode Node process on 127.0.0.1:4201
```

[`server.js`](server.js) serves this repo's demo; generated apps use `npx lensmyth dev` (same
hardened server: traversal-safe, hides dotfiles/infra, correct MIME for ESM). Point your
HTTPS reverse proxy at `127.0.0.1:4201`.

## Developing the SDK itself

```bash
npm test               # node --test — pure-logic units (history, storage, spatial focus, keymap)
npm run types          # emit TypeScript declarations from JSDoc → types/
npm pack               # runs tests + types (prepack), builds the publishable tarball
```

Layout:

```
src/                  the browser SDK (what gets vendored into apps)
  index.js            createApp() + all public exports
  core/               events · history (pure) · input (KEYMAP) · focus (linear+spatial)
                      · router (ScreenDef, back-control injection) · storage
  sensors/            orientation (permission flow + heading) · geolocation
  ui/components.js    DOM factories (el, card, button, …)
  theme/lensmyth.css      600×600 additive-display theme (CSS variables)
bin/lensmyth.mjs          CLI: create · screen · vendor · dev · build
lib/serve.mjs         shared hardened static server (Node-side)
templates/            what `lensmyth create` stamps out (shared/ + js/ + ts/ variants)
examples/hud/        repo demo — one module per screen
test/                 node:test units
types/                generated .d.ts (npm run types; shipped in the package)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for ground rules and the pack-based e2e workflow.

## Official platform docs

- [Build for display glasses (Meta blog)](https://developers.meta.com/blog/build-for-display-glasses/)
- [Web Apps documentation](https://wearables.developer.meta.com/docs/develop/webapps)
- [Meta's starter kit](https://github.com/facebookincubator/meta-wearables-webapp)
