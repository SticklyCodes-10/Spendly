# Spendly Project Status

**Last reviewed:** 30 November 2026  
**Current milestone:** BASE foundation (v0.1.0)  
**Overall:** BASE implementation is in place and the GitHub CI workflow has passed. The app has not yet had a full manual browser/device acceptance test, and no Android APK has been built.

## Status legend
- ✅ Done in the repository
- 🟡 In progress / needs verification
- ⬜ Not started

## BASE — completed

- ✅ Project foundation: HTML entry point, modular vanilla JavaScript, CSS design tokens, package scripts and build script.
- ✅ Responsive app shell and hash-based navigation.
- ✅ Welcome/onboarding flow.
- ✅ Home, Transactions, Budgets, Insights and Settings screens are present.
- ✅ Transactions, Budgets and Insights are explicitly placeholder screens (not functional finance features yet).
- ✅ Material 3 Expressive-inspired component styling, light/dark/system themes, and reduced-motion support.
- ✅ IndexedDB v1 foundation with migrations, generic storage helpers, preference persistence and a storage health check.
- ✅ Theme preference mirror to localStorage to prevent a theme flash.
- ✅ Optional service worker and app-shell cache for offline loading.
- ✅ No login, cloud sync, bank/card integrations, analytics or external runtime dependencies.
- ✅ Capacitor 8 configuration and Android-related npm scripts.
- ✅ README, architecture documentation and this status tracker.
- ✅ Unit tests for core store, theme resolution, greeting and preference validation.
- ✅ GitHub Actions CI: latest workflow run completed successfully, including dependency installation, tests and web build.

## BASE — in progress / verification remaining

- 🟡 Manual browser acceptance: verify first-run onboarding, navigation, theme persistence, IndexedDB preferences, settings, and offline reload in a real browser.
- 🟡 Android validation: generate the native Android project, sync the web build, install on a device/emulator and test the app lifecycle/offline behaviour.
- 🟡 Release readiness: create proper Android launcher icon assets and add a Content Security Policy after checking the app's actual resource needs.
- 🟡 Confirm GitHub Pages deployment is accessible and behaves correctly on refresh/deep links.

## Not started — future milestones

- ⬜ Transaction engine: manual income/expense entry, edit/delete, categories, dates, notes and transaction history.
- ⬜ Multi-currency support: currency selection, manual/offline rates and historical rate snapshots.
- ⬜ Budget management and spending limits.
- ⬜ Savings goals and pocket-money mode.
- ⬜ Charts, spending analytics and insights.
- ⬜ End-of-month summaries and recommendations.
- ⬜ Final Android release build and signing.

## Current known limitations

- The dashboard does not calculate a balance; the figures are placeholders.
- Transaction, budget and insight screens do not yet provide their advertised future functionality.
- The IndexedDB schema currently contains only `preferences` and `meta` stores.
- No `android/` native project or APK is committed/generated yet.
- Only an SVG app icon exists; Android launcher icon assets still need generating.
- No CSP meta policy is configured yet.
- The service worker precache list is maintained manually; update it when adding new app files.

## Recommended next step

Start **Milestone 1: Transaction Engine**. Add an IndexedDB migration for a `transactions` store, implement validated manual income/expense CRUD, connect the Transactions screen, then add tests for the transaction logic. Keep the app offline-first and do not add bank/card integrations or cloud dependencies.

## Commands

```bash
npm install
npm run dev
npm test
npm run build
npx cap add android        # once; requires Android tooling
npm run cap:sync
npm run android:open
```

## Manual acceptance checklist

- [ ] First launch opens Welcome; completing it opens Home.
- [ ] All five main tabs navigate and show the correct active state.
- [ ] Light, dark and system themes work and persist after reload.
- [ ] Preferences are present in IndexedDB (`spendly-db`).
- [ ] Display name saves and appears in the Home greeting.
- [ ] Storage health check reports success.
- [ ] App reloads while offline after the service worker has installed.
- [ ] Settings reset restores defaults and shows Welcome again.
- [ ] Android build installs and runs on a device/emulator.
