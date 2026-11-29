// Generic, promise-based key/value helpers over IndexedDB object stores.
// Every method rejects with StorageError (never a raw DOM exception).
import { DB_CONFIG } from '../config.js';
import { openDatabase } from './db.js';
import { StorageError } from './errors.js';

function run(storeName, mode, operation) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        let tx;
        try {
          tx = db.transaction(storeName, mode);
        } catch (error) {
          reject(new StorageError('Could not start a storage transaction.', error));
          return;
        }

        let result;
        try {
          const request = operation(tx.objectStore(storeName));
          request.onsuccess = () => {
            result = request.result;
          };
        } catch (error) {
          reject(new StorageError('Storage operation failed.', error));
          return;
        }

        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(new StorageError('Storage operation failed.', tx.error));
        tx.onabort = () => reject(new StorageError('Storage transaction was aborted.', tx.error));
      })
  );
}

export const storage = {
  get: (store, key) => run(store, 'readonly', (s) => s.get(key)),
  getAll: (store) => run(store, 'readonly', (s) => s.getAll()),
  put: (store, value) => run(store, 'readwrite', (s) => s.put(value)),
  remove: (store, key) => run(store, 'readwrite', (s) => s.delete(key)),
  clear: (store) => run(store, 'readwrite', (s) => s.clear()),

  async info() {
    const db = await openDatabase();
    return { name: db.name, version: db.version };
  },

  /** Writes then reads back a record to verify the database really works. */
  async healthCheck() {
    const stamp = Date.now();
    await storage.put(DB_CONFIG.stores.meta, { key: 'healthcheck', value: stamp });
    const row = await storage.get(DB_CONFIG.stores.meta, 'healthcheck');
    if (!row || row.value !== stamp) throw new StorageError('Read-back check failed.');
    return storage.info();
  }
};
