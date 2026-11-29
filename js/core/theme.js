// Theme management: resolves light/dark/system and applies it to <html>.

const darkQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const reducedMotionQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
let transitionTimer = null;

export const THEME_CHANGE_EVENT = 'spendly:themechange';

/** Pure: preference + system setting -> 'light' | 'dark'. */
export function resolveTheme(preference, systemPrefersDark) {
  if (preference === 'light' || preference === 'dark') return preference;
  return systemPrefersDark ? 'dark' : 'light';
}

export function getResolvedTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(preference, { animate = true } = {}) {
  const root = document.documentElement;
  const resolved = resolveTheme(preference, Boolean(darkQuery?.matches));
  const changed = root.dataset.theme !== resolved;

  if (changed && animate && !reducedMotionQuery?.matches) {
    root.classList.add('theme-transition');
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => root.classList.remove('theme-transition'), 500);
  }
  root.dataset.theme = resolved;

  // Keep the Android/browser UI chrome colour in sync with the surface token.
  const meta = document.querySelector('meta[name="theme-color"]');
  const surface = getComputedStyle(root).getPropertyValue('--c-surface').trim();
  if (meta && surface) meta.setAttribute('content', surface);

  if (changed) window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { theme: resolved } }));
  return resolved;
}

/** Subscribes to the store and the OS setting. Call once at startup. */
export function initTheme(store) {
  let lastPreference = null;

  const sync = () => {
    const preference = store.getState().preferences.theme;
    applyTheme(preference, { animate: lastPreference !== null });
    lastPreference = preference;
  };

  store.subscribe((state) => {
    if (state.preferences.theme !== lastPreference) sync();
  });

  darkQuery?.addEventListener?.('change', () => {
    if (store.getState().preferences.theme === 'system') applyTheme('system');
  });

  sync();
}
