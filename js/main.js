// Application entry point: wires storage, state, theme, router and the shell together.
import { APP, ROUTES, FEATURES, WELCOME_ROUTE } from './config.js';
import { appStore } from './core/appState.js';
import { initTheme, getResolvedTheme, THEME_CHANGE_EVENT } from './core/theme.js';
import { startRouter } from './core/router.js';
import { updatePreference } from './core/actions.js';
import { loadPreferences } from './storage/preferences.js';
import { h } from './utils/dom.js';
import { Header } from './ui/header.js';
import { BottomNav } from './ui/bottomNav.js';
import { IconButton } from './ui/components.js';
import { icon } from './ui/icons.js';
import { showToast } from './ui/feedback.js';
import { HomeScreen, SavingsScreen, HistoryScreen } from './finance.js';
import { SettingsScreen } from './screens/settings.js';
import { WelcomeScreen } from './screens/welcome.js';
import { offerProductTour } from './ui/productTour.js';

const SCREENS = { home: HomeScreen, savings: SavingsScreen, history: HistoryScreen, settings: SettingsScreen, welcome: WelcomeScreen };

const shell = { root: null, header: null, banners: null, main: null, nav: null, current: null, currentId: null };

function buildShell(container) {
  shell.header = h('div', { class: 'shell__header' });
  shell.banners = h('div', { class: 'shell__banners' });
  shell.main = h('main', { class: 'shell__main', id: 'main', tabindex: '-1' });
  shell.nav = BottomNav({ routes: ROUTES });
  shell.nav.hidden = false;
  shell.root = h('div', { class: 'shell' }, shell.header, shell.banners, shell.main, shell.nav);
  // Keep the splash overlay in place until the first route is fully rendered.
  container.append(shell.root);
}

function renderHeader(routeId) {
  const route = ROUTES.find((r) => r.id === routeId) || (routeId === 'welcome' ? { title: 'Welcome', subtitle: 'A fresh start with Spendly' } : null);
  if (!route) {
    shell.header.replaceChildren();
    return;
  }
  const isDark = getResolvedTheme() === 'dark';
  const toggle = IconButton({
    icon: isDark ? 'sun' : 'moon',
    label: isDark ? 'Switch to light theme' : 'Switch to dark theme',
    onClick: async () => {
      const result = await updatePreference('theme', isDark ? 'light' : 'dark');
      if (result.ok && !result.saved) showToast('Theme applied, but couldn’t be saved on this device.', { tone: 'error' });
    }
  });
  shell.header.replaceChildren(Header({ title: route.title, subtitle: route.subtitle, actions: [toggle] }));
}

function renderBanners(state) {
  const banners = [];
  if (state.storageStatus === 'error') {
    banners.push(h('div', { class: 'banner banner--error', role: 'alert' }, icon('alert', { size: 'sm' }), 'On-device storage isn’t available. Changes will only last for this session.'));
  }
  if (!state.online) {
    banners.push(h('div', { class: 'banner', role: 'status' }, icon('wifiOff', { size: 'sm' }), 'You’re offline. Spendly works fully without a connection.'));
  }
  shell.banners.replaceChildren(...banners);
}

function renderRoute() {
  shell.current?.destroy?.();
  const routeId = location.hash.slice(2).split('?')[0] || 'home';
  const element = (SCREENS[routeId] || HomeScreen)();
  shell.main.replaceChildren(element);
  shell.current = element;
  const isFirst = shell.currentId === null;
  shell.nav.hidden = routeId === 'welcome';
  shell.currentId = routeId;
  shell.nav.setActive(routeId);
  renderHeader(routeId);
  const route = ROUTES.find((r) => r.id === routeId) || (routeId === 'welcome' ? { title: 'Welcome' } : ROUTES[0]);
  document.title = `${route.title} · ${APP.name}`;
  window.scrollTo(0, 0);
  if (!isFirst) shell.main.focus({ preventScroll: true });
}

function registerServiceWorker() {
  if (!FEATURES.serviceWorker || !('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* offline cache is optional; the app works without it */
  });
}

function showFatalError(container) {
  container.replaceChildren(
    h('div', { class: 'splash', role: 'alert' }, h('p', { class: 't-title' }, 'Spendly couldn’t start'), h('p', { class: 't-muted' }, 'Please close and reopen the app.'))
  );
}

async function init() {
  const container = document.getElementById('app');
  const splash = container.querySelector('.splash');
  const startedAt = performance.now();
  // The wordmark plays first; the expressive loader takes over while app state is prepared.
  const loadingStage = window.setTimeout(() => splash?.classList.add('is-loading'), 1550);
  try {
    await document.fonts?.ready;
    const { preferences, status } = await loadPreferences();
    buildShell(container);
    appStore.setState({ preferences, storageStatus: status });
    initTheme(appStore);

    window.addEventListener('online', () => appStore.setState({ online: true }));
    window.addEventListener('offline', () => appStore.setState({ online: false }));
    window.addEventListener(THEME_CHANGE_EVENT, () => {
      if (shell.currentId) renderHeader(shell.currentId);
    });

    let lastBannerKey = '';
    const syncBanners = (state) => {
      const key = `${state.storageStatus}|${state.online}`;
      if (key === lastBannerKey) return;
      lastBannerKey = key;
      renderBanners(state);
    };
    appStore.subscribe(syncBanners);
    syncBanners(appStore.getState());

    startRouter({
      routes: [...ROUTES.map((route) => route.id), WELCOME_ROUTE],
      fallback: 'home',
      guard: (id) => {
        const onboarded = appStore.getState().preferences.onboarded === true;
        if (!onboarded && id !== 'welcome') return 'welcome';
        if (onboarded && id === 'welcome') return 'home';
        return null;
      },
      onRoute: renderRoute
    });

    registerServiceWorker();
    window.addEventListener('spendly:offer-tour', () => offerProductTour());
    window.addEventListener('spendly:finance', () => { /* currency changes are reflected on next render */ });

    // Never reveal a half-built screen. Keep the loader visible until routing is ready,
    // and guarantee enough time for the morphing loader to read as an intentional phase.
    await new Promise((resolve) => window.setTimeout(
      resolve,
      Math.max(0, 2300 - (performance.now() - startedAt))
    ));
    window.clearTimeout(loadingStage);
    splash?.classList.add('is-leaving');
    window.setTimeout(() => splash?.remove(), 420);
  } catch (error) {
    console.error('Startup failed:', error?.message);
    showFatalError(container);
  }
}

init();
