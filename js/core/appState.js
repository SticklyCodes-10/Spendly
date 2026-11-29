import { createStore } from './store.js';
import { DEFAULT_PREFERENCES } from '../utils/validate.js';

/** Single app-wide store. storageStatus: 'initializing' | 'ready' | 'error' */
export const appStore = createStore({
  preferences: { ...DEFAULT_PREFERENCES },
  storageStatus: 'initializing',
  online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true
});
