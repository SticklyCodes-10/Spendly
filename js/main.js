// Application entry point: wires storage, state, theme, router and the shell together.
import { APP, ROUTES, FEATURES, WELCOME_ROUTE, DEFAULT_ROUTE } from './config.js';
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
import { HomeScreen } from './screens/home.js';
import { TransactionsScreen } from './screens/transactions.js';
import { BudgetsScreen } from './screens/budgets.js';
import { InsightsScreen } from './screens/insights.js';
import { SettingsScreen } from './screens/settings.js';
import { WelcomeScreen } from './screens/welcome.js';

const SCREENS = {
  home: HomeScreen,
  transactions: TransactionsScreen,
  budgets: BudgetsScreen,
  insights: InsightsScreen,
  settings: SettingsScreen,
  [WELCOME_ROUTE]: WelcomeScreen
};

const shell = { root: null, header: null, banners: null, main: null, nav: null, current: null, currentId: null };

function buildShell(container) {
  shell.header = h('div', { class: 'shell__header' });
  shell.banners = h('div', { class: 'shell__banners' });
  shell.main = h('main', { class: 'shell__main', id: 'main', tabindex: '-1' });
  shell.nav = BottomNav({ routes: ROUTES });
  shell.root = h('div', { class: 'shell' }, shell.header, shell.banners, shell.main, shell.nav);
  container.replaceChildren(shell.root);
}

function renderHeader(routeId) {
  const route = ROUTES.find((r) => r.id === routeId);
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

function renderRoute(routeId) {
  shell.current?.destroy?.();

  const isWelcome = routeId === WELCOME_ROUTE;
  shell.root.classList.toggle('shell--bare', isWelcome);
  shell.nav.hidden = isWelcome;
  shell.nav.setActive(isWelcome ? null : routeId);

  const element = SCREENS[routeId]();
  shell.main.replaceChildren(element);
  shell.current = element;

  const isFirst = shell.currentId === null;
  shell.currentId = routeId;
  renderHeader(isWelcome ? null : routeId);

  const route = ROUTES.find((r) => r.id === routeId);
  document.title = route ? `${route.title === APP.name ? '' : `${route.title} · `}${APP.name}` : APP.name;
  window.scrollTo(0, 0);
  if (!isFirst && !isWelcome) shell.main.focus({ preventScroll: true });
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
  try {
    buildShell(container);

    const { preferences, status } = await loadPreferences();
    appStore.setState({ preferences, storageStatus: status });
    initTheme(appStore);

    window.addEventListener('online', () => appStore.setState({ online: true }));
    window.addEventListener('offline', () => appStore.setState({ online: false }));
    window.addEventListener(THEME_CHANGE_EVENT, () => shell.currentId && renderHeader(shell.currentId === WELCOME_ROUTE ? null : shell.currentId));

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
      routes: [...ROUTES.map((r) => r.id), WELCOME_ROUTE],
      fallback: DEFAULT_ROUTE,
      guard: (id) => {
        const { onboarded } = appStore.getState().preferences;
        if (!onboarded && id !== WELCOME_ROUTE) return WELCOME_ROUTE;
        if (onboarded && id === WELCOME_ROUTE) return DEFAULT_ROUTE;
        return null;
      },
      onRoute: renderRoute
    });

    registerServiceWorker();
  } catch (error) {
    console.error('Startup failed:', error?.message);
    showFatalError(container);
  }
}

init();
