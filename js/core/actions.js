// Application actions: validation + state + persistence. No DOM access here.
import { appStore } from './appState.js';
import { validatePreference, DEFAULT_PREFERENCES } from '../utils/validate.js';
import { savePreference, clearPreferences } from '../storage/preferences.js';

/**
 * Validate, apply to state immediately, then persist.
 * @returns {Promise<{ok: boolean, saved: boolean, value?: any, error?: string}>}
 *   ok    = input was valid and applied; saved = it was written to IndexedDB.
 */
export async function updatePreference(key, value) {
  const result = validatePreference(key, value);
  if (!result.ok) return { ok: false, saved: false, error: result.error };

  appStore.setState((s) => ({ preferences: { ...s.preferences, [key]: result.value } }));

  const persisted = await savePreference(key, result.value);
  if (!persisted.ok) {
    appStore.setState({ storageStatus: 'error' });
    return { ok: true, saved: false, value: result.value, error: persisted.error };
  }
  return { ok: true, saved: true, value: result.value };
}

/** Restore every preference to its default (also clears stored values). */
export async function resetPreferences() {
  appStore.setState({ preferences: { ...DEFAULT_PREFERENCES } });
  const cleared = await clearPreferences();
  if (!cleared.ok) appStore.setState({ storageStatus: 'error' });
  return { ok: true, saved: cleared.ok };
}
