# Spendly

> Your money. Your goals. Your control.

Spendly is an offline-first personal finance and expense-tracking app for everyone. It is **not** a bank app: it never connects to accounts, cards or payment services, needs no login, and keeps all data on the device.

This repository currently contains the **BASE milestone**: the app shell, design system, storage foundation and placeholder screens. Finance features (transactions, budgets, etc.) come in later milestones.

## Stack

HTML5 · CSS3 · vanilla JavaScript (ES modules) · IndexedDB · Capacitor 8 (Android). No UI framework. No runtime dependencies beyond Capacitor.

## Requirements

- Node.js **22+** and npm (required by Capacitor 8)
- Android: Android Studio 2025.2.1+ with an Android SDK (only for packaging)

## Install

```bash
npm install
```

## Develop

```bash
npm run dev      # static server at http://localhost:5173 (override with PORT=...)
```

ES modules and IndexedDB need `http://` — don't open `index.html` via `file://`.

## Test

```bash
npm test         # node:test unit tests for validation, store, theme resolution, formatting
```

Tests cover pure logic only. IndexedDB, rendering and navigation must be checked manually in a browser (see checklist in `PROJECT_STATUS.md`).

## Build web assets

```bash
npm run build    # copies index.html, sw.js, css/, js/, assets/ into dist/
```

## Android packaging (Capacitor)

`capacitor.config.json` is already set to app name **Spendly**, id **com.spendly.app**, web dir `dist`.

```bash
npm install
npm run build
npx cap add android        # once; creates the android/ project
npm run cap:sync           # build + copy web assets into android/
npm run android:open       # opens Android Studio

# Debug APK from the command line (Linux/macOS):
cd android && ./gradlew assembleDebug
# Windows: gradlew.bat assembleDebug
# Output: android/app/build/outputs/apk/debug/app-debug.apk
```

For a release build, create a keystore and use Android Studio → *Build → Generate Signed Bundle / APK*. Never commit keystores or passwords. App icons: replace the generated launcher icons (e.g. with `@capacitor/assets` using `assets/icon.svg` converted to a 1024×1024 PNG).

## Project layout

See [ARCHITECTURE.md](ARCHITECTURE.md). Current status: [PROJECT_STATUS.md](PROJECT_STATUS.md).
