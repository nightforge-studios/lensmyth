# {{APP_NAME}}

A [Meta Ray-Ban Display](https://wearables.developer.meta.com/docs/develop/webapps) web app
built with [Lensmyth](https://www.npmjs.com/package/lensmyth) (`lensmyth`).

## Develop

```bash
npm install
npm run dev        # http://127.0.0.1:4201 — arrows = swipe, Enter = pinch
```

Fake GPS/orientation via Chrome DevTools → More tools → **Sensors**.

## Add a screen

```bash
npm run new:screen -- weather "Weather"
```

Then import it in [app.js](app.js) and add it to the `SCREENS` list.

## Update the SDK

The SDK is **vendored** into `vendor/lensmyth/` (committed, so deploys are
self-contained static files — no build step, no CDN). After updating:

```bash
npm update lensmyth && npm run vendor
```

## Test on your glasses

1. Deploy this folder to any **HTTPS** static host (`npx vercel`, Netlify,
   Cloudflare Pages, or your own nginx).
2. Meta AI app (glasses paired, Developer Mode on) → **Web Apps → Add** → your URL.
3. On the glasses: swipe to move focus, **pinch** to select, and use the in-app
   **‹ Back** pill — the hardware back press opens the system menu and never
   reaches the app.
