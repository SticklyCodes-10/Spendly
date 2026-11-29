# Project Status

## Current milestone
BASE foundation (v0.1.0) — code complete; **not yet verified by running** (see Known issues).

## Completed components
- Project foundation: `index.html`, CSS (tokens/base/components/screens), ES-module JS, `package.json`, `.gitignore`
- App shell: init, responsive mobile-first layout, reusable header, bottom nav, cards, buttons, chips, segmented control, toast, confirm dialog
- Design system: M3 Expressive-inspired tokens, light + dark themes, system option, spring motion, reduced-motion support
- Storage: IndexedDB v1 with migrations, `StorageError`, safe CRUD service, preferences (theme, onboarded, displayName), health check
- Screens: Welcome (3 steps), Home, Transactions, Budgets, Insights (shells, labelled "Planned"), Settings (fully functional controls)
- Offline: no external dependencies; optional service worker (`sw.js`)
- Android prep: Capacitor 8 config (`com.spendly.app`, name Spendly, webDir `dist`), build script
- Docs: README, ARCHITECTURE, this file
- Tests: `test/*.test.js` (validation, store, theme resolution, greeting)

## Known issues / not done
- Code was authored without a shell: `npm install`, `npm test`, `npm run build`, `npx cap add android` and APK generation have **not been run**. Run them locally (below).
- `android/` project is not generated yet (needs `npx cap add android` and Android SDK).
- No launcher icon PNGs yet (only `assets/icon.svg`); use `@capacitor/assets` before release.
- No CSP meta tag yet — recommended hardening before release (`default-src 'self'`).
- Service worker precache list in `sw.js` is manual.
- Nav label "Activity" is used for the Transactions route to fit small screens.

## Important decisions
Hash routing; single observable store; optimistic preference updates with `{ok, saved}` result; IndexedDB as source of truth with a theme-only localStorage mirror; no `innerHTML`; no CDNs. See ARCHITECTURE.md.

## Next milestone
Transactions: DB migration v2 (`transactions` store), validation, add/edit/delete UI, list rendering. (Not started.)

## Commands
```bash
npm install
npm run dev                 # http://localhost:5173
npm test
npm run build
npx cap add android         # once
npm run cap:sync
npm run android:open
```

## Manual acceptance checklist
1. App loads, first run shows Welcome; finishing it lands on Home.
2. Navigate all 5 tabs; active pill animates; no dead buttons.
3. Toggle theme (header button and Settings); reload — theme persists.
4. DevTools → Application → IndexedDB → `spendly-db` has `preferences` rows.
5. Settings → save a name; reload — Home greeting uses it. Try 31+ characters → error shown.
6. Settings → Run storage check → "Storage OK".
7. DevTools → Network → Offline: reload still works (after one online visit, service worker active).
8. Settings → Reset preferences → Welcome shows again.
