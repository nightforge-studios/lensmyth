# Contributing to Lensmyth

Thanks for helping build the glasses web-app ecosystem!

## Ground rules

- **Zero runtime dependencies.** The SDK must stay copy-paste-able plain ES modules —
  no build step, no framework. Dev-only tooling is fine if it stays out of `src/`.
- **Small modules, one responsibility each.** New capability? New file under `src/`,
  re-exported from `src/index.js`.
- **JSDoc every public function.** Consumers get IntelliSense without TypeScript.
- **Respect the display physics.** Black is transparent, 600×600, no scroll, focus-based
  input only. Anything interactive must be reachable by D-pad alone.
- **The hardware back gesture never reaches the page** (system-reserved). Never design a
  flow that depends on `Escape`.

## Workflow

```bash
npm run dev     # demo at http://127.0.0.1:4201 — drive with arrows/Enter
npm test        # node --test (pure-logic units; no deps required)
npm run types   # regenerate .d.ts from JSDoc (must stay clean)
```

Touching the CLI or template? Verify the full consumer flow with a local pack:

```bash
npm pack
mkdir -p /tmp/lensmyth-e2e && cd /tmp/lensmyth-e2e
npm i <repo>/lensmyth-<version>.tgz
npx lensmyth create test-app && cd test-app && npx lensmyth dev
```

Manual checks before a PR: home → each screen → back, focus restore on return, and a
screen with no content focusables (Clock) must auto-focus its ‹ Back pill.

If you have Ray-Ban Display hardware, on-device verification notes in the PR
description are hugely appreciated — the emulation story is still young.

## Adding a screen to the example

```bash
npm run new:screen -- my-screen "My Screen"
```

Then import and register it in `examples/hud/app.js`.
