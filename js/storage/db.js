// IndexedDB initialisation with explicit, ordered schema migrations.
import { DB_CONFIG } from '../config.js';
import { StorageError } from './errors.js';

/**
 * Migrations are keyed by the version they upgrade TO and run in order.
 * To change the schema: bump DB_CONFIG.version and add the next migration here.
 * Never edit a shipped migration.
 */
const migrations = {
  1(db) {
    db.createObjectStore(DB_CONFIG.stores.preferences, { keyPath: 'key' });
    db.createObjectStore(DB_CONFIG.stores.meta, { keyPath: 'key' });
  }
};

let dbPromise = null;

export function openDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new StorageError('IndexedDB is not available in this environment.'));
      return;
    }

    let request;
    try {
      request = indexedDB.open(DB_CONFIG.name, DB_CONFIG.version);
    } catch (error) {
      reject(new StorageError('Could not open the local database.', error));
      return;
    }

    request.onupgradeneeded = (event) => {
      const db = request.result;
      for (let v = event.oldVersion + 1; v <= (event.newVersion ?? DB_CONFIG.version); v += 1) {
        migrations[v]?.(db, request.transaction);
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      // Another tab upgraded the schema: close so it is not blocked, and reopen lazily next time.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => reject(new StorageError('Could not open the local database.', request.error));
    request.onblocked = () => reject(new StorageError('Database upgrade is blocked by another open tab.'));
  }).catch((error) => {
    dbPromise = null; // allow a retry
    throw error;
  });

  return dbPromise;
}
