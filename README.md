# Lensmyth

*by [Nightforge Studios](https://nightforge.org) · [github.com/nightforge-studios](https://github.com/nightforge-studios)*

**Build web apps for Meta Ray-Ban Display glasses** — zero dependencies, no build step,
plain ES modules (TypeScript optional). Lensmyth gives you the pieces every glasses web app
needs and none of the ceremony:

- **D-pad focus navigation** — Neural Band swipes/pinches, linear + spatial strategies
- **Screen router with in-app back** — the hardware back gesture never reaches your app
  ([why](DOCS.md#-the-back-gesture-does-not-reach-your-app)); Lensmyth injects a focusable
  `‹ Back` pill so wearers are never stranded
- **Sensors & storage** — compass, GPS, namespaced localStorage, permission flows handled
- **UI kit + theme** tuned for the 600×600 additive display (black = transparent!)
- **A CLI** that scaffolds complete apps, screens, and a hardened dev server
- **Typed end to end** — `.d.ts` shipped; optional TypeScript template that still
  compiles down to a plain-JS static web app

## Quick start

```bash
npx lensmyth create my-glasses-app          # plain JavaScript
npx lensmyth create my-glasses-app --ts     # TypeScript
cd my-glasses-app
npm install
npm run dev        # http://127.0.0.1:4201 — arrows = swipe, Enter = pinch
```

You get a runnable two-screen app with the required platform meta tags, an icon, and the
SDK wired up. Grow it with `npm run new:screen -- weather "Weather"`.

A screen is just an object:

```js
import { createApp } from 'lensmyth';

const app = createApp({ root: '#app' });

app.screen({
  id: 'home',
  root: true,
  render({ el, navigate }) { /* build DOM — see the UI kit */ },
});

app.start('home');
```

## Documentation

**[→ Full documentation](DOCS.md)** — platform primer, the back-gesture warning, screens
& focus APIs, UI kit, sensors, TypeScript guide, CLI reference, testing on your glasses,
and production serving.

Also: [`examples/hud/`](examples/hud/) (four-screen demo, `npm run dev` to try it) ·
[CONTRIBUTING.md](CONTRIBUTING.md) · [MIT license](LICENSE)

---

Lensmyth is built and maintained by [Nightforge Studios](https://nightforge.org).
