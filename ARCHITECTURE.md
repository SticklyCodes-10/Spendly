# Spendly Architecture

## Principles
Offline-first, no framework, small ES modules, business logic separate from rendering, no circular imports, no network calls.

## Folder structure
```
index.html            entry point (loads CSS + js/main.js)
sw.js                 optional service worker (shell cache)
capacitor.config.json Capacitor / Android config
css/
  tokens.css          ALL design tokens (colour roles, spacing, shape, type, motion); light + dark
  base.css            reset, type scale, a11y helpers, reduced-motion
  components.css      reusable component styles
  screens.css         shell layout + screen styles
js/
  main.js             app init: shell, storage load, theme, router, banners, SW
  config.js           constants (app info, DB schema, routes). Imports nothing.
  theme-boot.js       classic script: sets theme before first paint (localStorage mirror)
  core/               store.js (observable store), appState.js, actions.js, router.js, theme.js
  storage/            errors.js, db.js (open + migrations), storageService.js (CRUD), preferences.js
  utils/              dom.js (safe builder), validate.js, format.js (pure)
  ui/                 icons.js, components.js, header.js, bottomNav.js, feedback.js (toast/dialog)
  screens/            welcome, home, transactions, budgets, insights, settings
scripts/              build.js (copy to dist/), serve.js (dev server)
test/                 node:test unit tests (pure modules only)
```

## Dependency direction
`screens → ui, core, storage, utils → config`. `core/actions.js` → `storage/preferences.js` → `storage/storageService.js` → `storage/db.js`. `utils/*`, `core/store.js` and `config.js` have no DOM/storage dependencies.

## Key decisions
- **State**: one observable store (`appStore`) with `preferences`, `storageStatus` (`initializing|ready|error`), `online`. Screens may expose `element.destroy()` to unsubscribe on route change.
- **Actions**: `updatePreference` validates → updates state → persists; returns `{ok, saved}` so the UI can report failures. State is applied optimistically so the app stays usable if storage fails.
- **Storage**: IndexedDB `spendly-db` v1, stores `preferences` and `meta`. Migrations are an ordered map in `db.js`; to change the schema bump `DB_CONFIG.version` and add the next migration (never edit shipped ones). Every storage method rejects with `StorageError`.
- **LocalStorage**: only `spendly.theme` — a mirror used to avoid a theme flash. IndexedDB is the source of truth.
- **Theme**: `data-theme="light|dark"` on `<html>`; preference is `light|dark|system`. Components use only CSS custom properties from `tokens.css`.
- **Routing**: hash routes (`#/home`). A guard sends first-time users to `#/welcome`.
- **Security**: DOM is built with `h()` using text nodes; no `innerHTML` anywhere. Inputs validated in `validate.js`. No external requests, no analytics, no permissions.
- **Offline**: no external fonts/scripts/CDNs. `sw.js` precaches the shell and uses stale-while-revalidate for same-origin GETs. When adding files, add them to `SHELL` in `sw.js` and bump `CACHE_VERSION`.

## Adding a feature (pattern)
1. Add stores via a new DB migration. 2. Add a storage module under `js/storage/` and pure logic under `js/core/` or a new `js/features/<name>/`. 3. Add validation in `utils/`. 4. Build the screen in `js/screens/` using `ui/` components. 5. Add unit tests for pure logic.
