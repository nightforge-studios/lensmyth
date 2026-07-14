# {{APP_NAME}}

A [Meta Ray-Ban Display](https://wearables.developer.meta.com/docs/develop/webapps) web app
built in **TypeScript** with [Lensmyth](https://www.npmjs.com/package/lensmyth)
(`lensmyth`).

## Develop

```bash
npm install
npm run dev        # tsc --watch + server at http://127.0.0.1:4201
```

`npm run dev` compiles `src/**/*.ts` → `js/` continuously and serves the app.
Arrows = swipe, Enter = pinch. Fake GPS/orientation via Chrome DevTools →
More tools → **Sensors**.

TypeScript notes:

- Screen modules type themselves with `import type { ScreenDef } from 'lensmyth'`.
- Relative imports use `.js` extensions (`./screens/home.js`) — TypeScript
  resolves them to the `.ts` sources, and the emitted browser ESM needs them.

## Build

```bash
npm run build      # one-shot tsc → js/
```

`js/` is committed so the folder deploys as-is. Prefer building in CI instead?
Add `js/` to `.gitignore` and run `npm ci && npm run build` as your host's
build command.

## Add a screen

```bash
npm run new:screen -- weather "Weather"     # creates src/screens/weather.ts
```

Then import it in [src/app.ts](src/app.ts) and add it to the `SCREENS` list.

## Update the SDK

The SDK is **vendored** into `vendor/lensmyth/` (committed, so deploys are
self-contained static files — no bundler, no CDN). After updating:

```bash
npm update lensmyth && npm run vendor
```

## Test on your glasses

1. Build, then deploy this folder to any **HTTPS** static host (`npx vercel`,
   Netlify, Cloudflare Pages, or your own nginx).
2. Meta AI app (glasses paired, Developer Mode on) → **Web Apps → Add** → your URL.
3. On the glasses: swipe to move focus, **pinch** to select, and use the in-app
   **‹ Back** pill — the hardware back press opens the system menu and never
   reaches the app.
