/* Spendly service worker — optional offline cache for the app shell.
   Strategy: precache known shell files, then stale-while-revalidate for same-origin GETs.
   Bump CACHE_VERSION when shipping changes to force old caches to be removed. */
const CACHE_VERSION = 'spendly-shell-v6';

const SHELL = [
  './',
  './index.html',
  './assets/icon.svg',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './css/screens.css',
  './js/theme-boot.js',
  './js/main.js',
  './js/finance.js',
  './js/config.js',
  './js/core/appState.js',
  './js/core/store.js',
  './js/core/router.js',
  './js/core/theme.js',
  './js/core/actions.js',
  './js/storage/errors.js',
  './js/storage/db.js',
  './js/storage/storageService.js',
  './js/storage/preferences.js',
  './js/utils/dom.js',
  './js/utils/validate.js',
  './js/utils/format.js',
  './js/ui/icons.js',
  './js/ui/components.js',
  './js/ui/feedback.js',
  './js/ui/header.js',
  './js/ui/bottomNav.js',
  './js/screens/welcome.js',
  './js/screens/home.js',
  './js/screens/transactions.js',
  './js/screens/budgets.js',
  './js/screens/insights.js',
  './js/screens/settings.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      // Add individually so one missing file never blocks installation.
      Promise.all(SHELL.map((url) => cache.add(url).catch(() => undefined)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // never touch third-party requests

  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => undefined);
      if (cached) return cached;
      const fresh = await network;
      if (fresh) return fresh;
      if (request.mode === 'navigate') return (await cache.match('./index.html')) || Response.error();
      return Response.error();
    })
  );
});
