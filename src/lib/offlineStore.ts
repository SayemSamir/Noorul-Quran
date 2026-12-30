// Shared persistent IndexedDB storage for full offline Quran, Tafsir (29 sources across 6 languages), and Hadith (25 books).
// Works identically on mobile browsers, tablets, desktops, PWAs, and Android Capacitor WebViews.

export type OfflineStoreName = 'tafsir_surahs' | 'quran_surahs' | 'hadith_books';

const DB_NAME = 'noorul_offline_db_v1';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function isIdbAvailable(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

export function openOfflineDb(): Promise<IDBDatabase> {
  if (!isIdbAvailable()) {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('tafsir_surahs')) {
          db.createObjectStore('tafsir_surahs');
        }
        if (!db.objectStoreNames.contains('quran_surahs')) {
          db.createObjectStore('quran_surahs');
        }
        if (!db.objectStoreNames.contains('hadith_books')) {
          db.createObjectStore('hadith_books');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('Failed to open offline IndexedDB'));
      };
    } catch (err) {
      dbPromise = null;
      reject(err);
    }
  });
  return dbPromise;
}

export async function getOfflineValue<T>(
  storeName: OfflineStoreName,
  key: string
): Promise<T | null> {
  try {
    const db = await openOfflineDb();
    return await new Promise<T | null>((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function setOfflineValue<T>(
  storeName: OfflineStoreName,
  key: string,
  value: T
): Promise<boolean> {
  try {
    const db = await openOfflineDb();
    return await new Promise<boolean>((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    });
  } catch {
    return false;
  }
}

export async function deleteOfflineValue(
  storeName: OfflineStoreName,
  key: string
): Promise<boolean> {
  try {
    const db = await openOfflineDb();
    return await new Promise<boolean>((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

export async function listOfflineKeys(storeName: OfflineStoreName): Promise<string[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise<string[]>((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAllKeys();
      req.onsuccess = () => resolve((req.result || []).map((k) => String(k)));
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function deleteOfflineKeysByPrefix(
  storeName: OfflineStoreName,
  prefix: string
): Promise<number> {
  try {
    const keys = await listOfflineKeys(storeName);
    const matches = keys.filter((k) => k.startsWith(prefix));
    if (matches.length === 0) return 0;
    const db = await openOfflineDb();
    return await new Promise<number>((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const k of matches) {
        store.delete(k);
      }
      tx.oncomplete = () => resolve(matches.length);
      tx.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

export async function getAllOfflineEntries<T>(
  storeName: OfflineStoreName
): Promise<Array<{ key: string; value: T }>> {
  try {
    const db = await openOfflineDb();
    return await new Promise<Array<{ key: string; value: T }>>((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const out: Array<{ key: string; value: T }> = [];
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          out.push({ key: String(cursor.key), value: cursor.value as T });
          cursor.continue();
        } else {
          resolve(out);
        }
      };
      cursorReq.onerror = () => resolve(out);
    });
  } catch {
    return [];
  }
}

export async function getDeviceStorageEstimate(): Promise<{
  usageBytes: number;
  quotaBytes: number;
}> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usageBytes: Number(est.usage || 0),
        quotaBytes: Number(est.quota || 0),
      };
    }
  } catch {
    // ignore
  }
  return { usageBytes: 0, quotaBytes: 0 };
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}
