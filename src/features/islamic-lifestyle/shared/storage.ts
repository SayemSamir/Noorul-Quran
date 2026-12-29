import type { PrayerNotifMap, PrayerSettings } from './types';

const DB_NAME = 'noorul_lifestyle_v1';
const DB_VERSION = 1;
const STORE_KV = 'kv';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open error'));
  });
}

export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(`nq_ls_${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(`nq_ls_${key}`, JSON.stringify(value));
    } catch {
      // ignore quota
    }
  }
}

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota
  }
}

export const KEY_PRAYER_SETTINGS = 'noorul_ls_prayer_settings_v1';
export const KEY_PRAYER_NOTIFS = 'noorul_ls_prayer_notifs_v1';
export const KEY_SYNC_META = 'noorul_ls_sync_meta_v1';
export const KEY_DUA_STATE = 'noorul_ls_dua_state_v1';
export const KEY_CALENDAR_PREFS = 'noorul_ls_calendar_prefs_v1';
export const KEY_LEARNING_PROGRESS = 'noorul_ls_learning_progress_v1';
export const KEY_ZAKAT_HISTORY = 'noorul_ls_zakat_history_v1';
export const KEY_CUSTOM_REMINDERS = 'noorul_ls_custom_reminders_v1';
export const KEY_ASMA_STATE = 'noorul_ls_asma_state_v1';
export const KEY_LIBRARY_NOTES = 'noorul_ls_library_notes_v1';
export const KEY_DAILY_AMAL = 'noorul_ls_daily_amal_v1';
export const KEY_HAJJ_STATE = 'noorul_ls_hajj_state_v1';
export const KEY_JANAZAH_STATE = 'noorul_ls_janazah_state_v1';
export const KEY_DICTIONARY_FAVS = 'noorul_ls_dictionary_favs_v1';
export const KEY_DICTIONARY_QURAN_FAVS = 'noorul_ls_dictionary_quran_favs_v1';
export const KEY_TASBIH_STATE = 'noorul_ls_tasbih_state_v1';
export const KEY_HALAL_FAVS = 'noorul_ls_halal_favs_v1';
export const KEY_ZAKAT_RATES_CACHE = 'noorul_ls_zakat_rates_v1';
export const KEY_LIFESTYLE_PREFS = 'noorul_ls_prefs_v1';

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  districtId: 'dhaka',
  useCustomCoords: false,
  method: 1, // University of Islamic Sciences, Karachi (widely used in Bangladesh)
  school: 1, // Hanafi (most common in Bangladesh; Shafi selectable)
  timeFormat: '12',
  adjustments: {
    Fajr: 0,
    Dhuhr: 0,
    Asr: 0,
    Maghrib: 0,
    Isha: 0,
  },
};

export const DEFAULT_PRAYER_NOTIFS: PrayerNotifMap = {
  Fajr: { enabled: false, minutesBefore: 10, mode: 'reminder' },
  Dhuhr: { enabled: false, minutesBefore: 10, mode: 'reminder' },
  Asr: { enabled: false, minutesBefore: 10, mode: 'reminder' },
  Maghrib: { enabled: false, minutesBefore: 5, mode: 'reminder' },
  Isha: { enabled: false, minutesBefore: 10, mode: 'reminder' },
};

export interface SyncMeta {
  prayerLastSync: string | null;
  calendarLastSync: string | null;
  duaLastSync: string | null;
  learningLastSync: string | null;
  asmaLastSync: string | null;
  hajjLastSync: string | null;
  janazahLastSync: string | null;
  dictionaryLastSync: string | null;
}

export function getSyncMeta(): SyncMeta {
  return lsGet<SyncMeta>(KEY_SYNC_META, {
    prayerLastSync: null,
    calendarLastSync: null,
    duaLastSync: null,
    learningLastSync: null,
    asmaLastSync: null,
    hajjLastSync: null,
    janazahLastSync: null,
    dictionaryLastSync: null,
  });
}

export function updateSyncMeta(patch: Partial<SyncMeta>): SyncMeta {
  const next = { ...getSyncMeta(), ...patch };
  lsSet(KEY_SYNC_META, next);
  return next;
}
