// Central configuration. Imports nothing, so any module can depend on it safely.

export const APP = Object.freeze({
  name: 'Spendly',
  tagline: 'Your money. Your goals. Your control.',
  version: '0.1.0',
  id: 'com.spendly.app'
});

export const DB_CONFIG = Object.freeze({
  name: 'spendly-db',
  version: 1,
  stores: Object.freeze({
    preferences: 'preferences',
    meta: 'meta'
  })
});

export const THEMES = Object.freeze(['light', 'dark', 'system']);
export const THEME_MIRROR_KEY = 'spendly.theme'; // small localStorage mirror used only to avoid a theme flash

export const NAME_MAX_LENGTH = 30;

export const FEATURES = Object.freeze({
  serviceWorker: true // optional offline shell cache (see /sw.js)
});

export const ROUTES = Object.freeze([
  { id: 'home', label: 'Home', icon: 'home', title: 'Spendly', subtitle: APP.tagline },
  { id: 'transactions', label: 'Activity', icon: 'receipt', title: 'Transactions', subtitle: 'Everything you earn and spend' },
  { id: 'budgets', label: 'Budgets', icon: 'pie', title: 'Budgets', subtitle: 'Plan ahead, stay in control' },
  { id: 'insights', label: 'Insights', icon: 'bars', title: 'Insights', subtitle: 'See where your money goes' },
  { id: 'settings', label: 'Settings', icon: 'settings', title: 'Settings', subtitle: 'Make Spendly yours' }
]);

export const WELCOME_ROUTE = 'welcome';
export const DEFAULT_ROUTE = 'home';
