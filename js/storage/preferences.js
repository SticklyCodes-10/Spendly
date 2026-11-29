// Preference persistence: IndexedDB is the source of truth; only the theme is mirrored to
// localStorage (tiny, non-critical) so the correct theme can be applied before first paint.
import { DB_CONFIG, THEME_MIRROR_KEY } from '../config.js';
import { storage } from './storageService.js';
import { DEFAULT_PREFERENCES, validatePreference } from '../utils/validate.js';

const STORE = DB_CONFIG.stores.preferences;

function mirrorTheme(theme) {
  try {
    localStorage.setItem(THEME_MIRROR_KEY, theme);
  } catch {
    /* non-critical */
  }
}

function readThemeMirror() {
  try {
    const value = localStorage.getItem(THEME_MIRROR_KEY);
    return validatePreference('theme', value).ok ? value : null;
  } catch {
    return null;
  }
}

/** Never throws. Returns defaults merged with every valid stored value. */
export async function loadPreferences() {
  const preferences = { ...DEFAULT_PREFERENCES };
  try {
    const rows = await storage.getAll(STORE);
    for (const row of rows) {
      const checked = validatePreference(row?.key, row?.value);
      if (checked.ok) preferences[row.key] = checked.value; // invalid/unknown rows are ignored
    }
    mirrorTheme(preferences.theme);
    return { preferences, status: 'ready' };
  } catch (error) {
    const mirrored = readThemeMirror();
    if (mirrored) preferences.theme = mirrored;
    return { preferences, status: 'error', error: error.message };
  }
}

/** Never throws. */
export async function savePreference(key, value) {
  if (key === 'theme') mirrorTheme(value); // keep theme even if IndexedDB fails
  try {
    await storage.put(STORE, { key, value, updatedAt: Date.now() });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

/** Never throws. */
export async function clearPreferences() {
  mirrorTheme(DEFAULT_PREFERENCES.theme);
  try {
    await storage.clear(STORE);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}
