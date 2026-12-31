import { apiUrl } from './apiBase';

const DB_NAME = 'noorul_quran_audio_v1';
const DB_VERSION = 1;
const STORE_CLIPS = 'clips';
const STORE_META = 'surah_meta';

export interface OfflineSurahMeta {
  key: string; // `${reciterId}:${surahNumber}:${mode}`
  reciterId: string;
  reciterName: string;
  surahNumber: number;
  surahName: string;
  mode: 'surah' | 'ayah';
  totalSizeBytes: number;
  itemCount: number;
  savedAt: string;
}

interface StoredClip {
  key: string;
  blob: Blob;
  sizeBytes: number;
  savedAt: string;
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CLIPS)) {
        db.createObjectStore(STORE_CLIPS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio database'));
  });
}

export function buildSurahAudioKey(reciterId: string, surahNumber: number): string {
  return `surah:${reciterId}:${surahNumber}`;
}

export function buildAyahAudioKey(reciterId: string, globalAyahNumber: number): string {
  return `ayah:${reciterId}:${globalAyahNumber}`;
}

export function buildSurahMetaKey(
  reciterId: string,
  surahNumber: number,
  mode: 'surah' | 'ayah'
): string {
  return `${reciterId}:${surahNumber}:${mode}`;
}

export async function getOfflineAudioBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openAudioDb();
    return await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(STORE_CLIPS, 'readonly');
      const req = tx.objectStore(STORE_CLIPS).get(key);
      req.onsuccess = () => {
        const result = req.result as StoredClip | undefined;
        resolve(result?.blob ?? null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveOfflineAudioBlob(key: string, blob: Blob): Promise<void> {
  const db = await openAudioDb();
  const record: StoredClip = {
    key,
    blob,
    sizeBytes: blob.size,
    savedAt: new Date().toISOString(),
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CLIPS, 'readwrite');
    tx.objectStore(STORE_CLIPS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save audio clip'));
  });
}

export async function saveOfflineSurahMeta(meta: OfflineSurahMeta): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put(meta);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save audio metadata'));
  });
}

export async function listOfflineSurahMeta(): Promise<OfflineSurahMeta[]> {
  try {
    const db = await openAudioDb();
    return await new Promise<OfflineSurahMeta[]>((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).getAll();
      req.onsuccess = () => {
        const rows = (req.result as OfflineSurahMeta[]) ?? [];
        rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
        resolve(rows);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function deleteOfflineSurah(
  reciterId: string,
  surahNumber: number,
  mode: 'surah' | 'ayah',
  globalAyahNumbers?: number[]
): Promise<void> {
  const db = await openAudioDb();
  const metaKey = buildSurahMetaKey(reciterId, surahNumber, mode);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_CLIPS, STORE_META], 'readwrite');
    const clipStore = tx.objectStore(STORE_CLIPS);
    const metaStore = tx.objectStore(STORE_META);
    if (mode === 'surah') {
      clipStore.delete(buildSurahAudioKey(reciterId, surahNumber));
    } else if (globalAyahNumbers) {
      for (const n of globalAyahNumbers) {
        clipStore.delete(buildAyahAudioKey(reciterId, n));
      }
    }
    metaStore.delete(metaKey);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to remove offline audio'));
  });
}

export async function fetchAudioViaProxy(
  upstreamUrl: string,
  signal?: AbortSignal,
  onProgress?: (loadedBytes: number, totalBytes: number) => void
): Promise<Blob> {
  // Try proxy first for guaranteed CORS + byte streaming across all verified reciters
  const proxyUrl = apiUrl(`/api/audio/proxy?url=${encodeURIComponent(upstreamUrl)}`);
  let res: Response | null = null;
  try {
    const proxyRes = await fetch(proxyUrl, { signal });
    if (proxyRes.ok && !(proxyRes.headers.get('content-type') ?? '').includes('text/html')) {
      res = proxyRes;
    }
  } catch {
    // Proxy unavailable in standalone APK / static host — fall back directly
  }

  if (!res) {
    res = await fetch(upstreamUrl, { signal });
  }

  if (!res.ok) {
    throw new Error(`Audio download failed (${res.status})`);
  }

  let blob: Blob;
  if (onProgress && res.body && typeof res.body.getReader === 'function') {
    const total = Number(res.headers.get('content-length') || 0);
    const reader = res.body.getReader();
    const chunks: BlobPart[] = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        onProgress(loaded, total);
      }
    }
    blob = new Blob(chunks, { type: res.headers.get('content-type') || 'audio/mpeg' });
  } else {
    blob = await res.blob();
  }

  if (blob.size < 500) {
    throw new Error('Downloaded audio file is empty');
  }
  return blob;
}

export async function estimateAudioStorage(): Promise<{ usage: number; quota: number } | null> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usage: typeof est.usage === 'number' ? est.usage : 0,
        quota: typeof est.quota === 'number' ? est.quota : 0,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

export function formatAudioSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
