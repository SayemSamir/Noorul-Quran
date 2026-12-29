import type { LibraryBook, OfflineBookMeta } from '../types';
import {
  apiUrl,
  detectBackendAvailable,
  isBackendAvailableSync,
  isNativeApp,
  markBackendUnavailable,
  nativeHttpGetBytes,
} from './apiBase';
import { resolveClientDiPdfUrl } from './clientLibrary';

const DB_NAME = 'noorul_quran_library_v1';
const DB_VERSION = 1;
const META_STORE = 'meta';
const PDF_STORE = 'pdfs';
const PROGRESS_KEY = 'noorul_quran_library_progress_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'book.id' });
      }
      if (!db.objectStoreNames.contains(PDF_STORE)) {
        db.createObjectStore(PDF_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function makeSafeAsciiFilename(raw: string): string {
  const cleaned = raw
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[^A-Za-z0-9._ -]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 70);
  return `${cleaned || 'islamic-book'}.pdf`;
}

export function hasPdfMagicBytes(buffer: ArrayBuffer | Uint8Array): boolean {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.byteLength < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

export function buildPdfProxyUrl(pdfUrl: string, filenameSeed: string, download = false): string {
  const filename = makeSafeAsciiFilename(filenameSeed);
  return apiUrl(
    `/api/library/pdf?url=${encodeURIComponent(pdfUrl)}&filename=${encodeURIComponent(filename)}&download=${download ? '1' : '0'}`
  );
}

export function buildCoverProxyUrl(coverUrl: string): string {
  if (!coverUrl) return '';
  if (isNativeApp() || isBackendAvailableSync() === false) {
    return coverUrl;
  }
  return apiUrl(`/api/library/cover?url=${encodeURIComponent(coverUrl)}`);
}

export function getCoverCandidates(coverUrl: string): string[] {
  if (!coverUrl) return [];

  // Normalize Google Drive /file/d/<id>/view links directly to fast image thumbnails
  const gdriveMatch = coverUrl.match(/^https?:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
  const shafiqulMatch = coverUrl.match(
    /^https?:\/\/library\.shafiqul\.org\/api\/(?:ebook\/thumb|library\/cover)\/([A-Za-z0-9_-]+)/i
  );

  // Generate high-definition bt and fallback st variants for Dawat-e-Islami covers
  const isDi = coverUrl.includes('dawateislami.net');
  const urls: string[] = [];

  if (gdriveMatch) {
    urls.push(`https://drive.google.com/thumbnail?id=${gdriveMatch[1]}&sz=w600`);
  } else if (shafiqulMatch) {
    urls.push(`https://drive.google.com/thumbnail?id=${shafiqulMatch[1]}&sz=w600`);
    urls.push(coverUrl);
  } else if (isDi) {
    const btUrl = coverUrl.replace(/\/st(\d+\.(?:jpe?g|png))$/i, '/bt$1');
    const stUrl = coverUrl.replace(/\/bt(\d+\.(?:jpe?g|png))$/i, '/st$1');
    urls.push(btUrl);
    if (stUrl !== btUrl) urls.push(stUrl);
  } else {
    urls.push(coverUrl);
  }

  const candidates: string[] = [];
  const hasBackend = isBackendAvailableSync() !== false && !isNativeApp();

  for (const u of urls) {
    if (hasBackend) {
      const proxied = apiUrl(`/api/library/cover?url=${encodeURIComponent(u)}`);
      if (proxied && !candidates.includes(proxied)) {
        candidates.push(proxied);
      }
    }
    if (!candidates.includes(u)) {
      candidates.push(u);
    }
  }

  return candidates;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getBookLastPage(bookId: string): number {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return 1;
    const map = JSON.parse(raw) as Record<string, number>;
    return Math.max(1, Number(map[bookId] || 1));
  } catch {
    return 1;
  }
}

export function setBookLastPage(bookId: string, page: number): void {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    map[bookId] = Math.max(1, page);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export async function listOfflineBooks(): Promise<OfflineBookMeta[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readonly');
      const store = tx.objectStore(META_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as OfflineBookMeta[]) || [];
        list.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getOfflinePdfBuffer(bookId: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDb();
    const buf = await new Promise<ArrayBuffer | null>((resolve, reject) => {
      const tx = db.transaction(PDF_STORE, 'readonly');
      const req = tx.objectStore(PDF_STORE).get(bookId);
      req.onsuccess = () => resolve((req.result as ArrayBuffer) || null);
      req.onerror = () => reject(req.error);
    });
    if (buf && !hasPdfMagicBytes(buf)) {
      await removeOfflineBook(bookId).catch(() => {});
      return null;
    }
    return buf;
  } catch {
    return null;
  }
}

export async function resolveEffectivePdfUrl(book: LibraryBook): Promise<string> {
  if (book.source === 'dawateislami' && book.slug) {
    const hasBackend = await detectBackendAvailable();
    if (hasBackend) {
      try {
        const r = await fetch(
          apiUrl(
            `/api/library/di/resolve?lang=${encodeURIComponent(book.languageCode)}&slug=${encodeURIComponent(book.slug)}&url=${encodeURIComponent(book.pdfUrl)}`
          )
        );
        const ct = (r.headers.get('content-type') || '').toLowerCase();
        if (r.ok && ct.includes('application/json')) {
          const data = (await r.json()) as { pdfUrl?: string };
          if (data.pdfUrl) return data.pdfUrl;
        } else if (ct.includes('text/html')) {
          markBackendUnavailable();
        }
      } catch {
        // fall through to client resolve
      }
    }
    return resolveClientDiPdfUrl(book);
  }
  return book.pdfUrl;
}

async function readResponsePdfWithProgress(
  res: Response,
  onProgress?: (pct: number, receivedBytes: number, totalBytes: number) => void
): Promise<ArrayBuffer> {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/json')) {
    throw new Error('Unexpected non-PDF response');
  }
  const totalBytes = Number(res.headers.get('content-length') || 0);
  let buffer: ArrayBuffer;

  if (res.body && onProgress) {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        const pct = totalBytes > 0 ? Math.min(99, Math.round((received / totalBytes) * 100)) : 50;
        onProgress(pct, received, totalBytes);
      }
    }
    const merged = new Uint8Array(received);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await res.arrayBuffer();
  }

  if (!hasPdfMagicBytes(buffer)) {
    throw new Error('Downloaded file is not a valid PDF document');
  }
  return buffer;
}

/**
 * Fetches raw PDF bytes cleanly across every runtime:
 * 1) Express proxy if available
 * 2) Direct CORS fetch (Al-Islam / iBook)
 * 3) Capacitor native HTTP bypass on Android APK (Dawat-e-Islami / redirects)
 */
export async function fetchPdfBufferResilient(
  effectivePdfUrl: string,
  book: LibraryBook,
  downloadFlag = false,
  onProgress?: (pct: number, receivedBytes: number, totalBytes: number) => void
): Promise<ArrayBuffer> {
  const hasBackend = await detectBackendAvailable();

  // 1) Server proxy when Express backend exists
  if (hasBackend) {
    try {
      const proxyUrl = buildPdfProxyUrl(effectivePdfUrl, book.slug || book.title, downloadFlag);
      const res = await fetch(proxyUrl);
      if (res.ok) {
        return await readResponsePdfWithProgress(res, onProgress);
      }
    } catch {
      // fall back to direct fetch
    }
  }

  // 2) Direct CORS fetch (works on Al-Islam files*.alislam.cloud & iBook *.filesusr.com)
  try {
    const directRes = await fetch(effectivePdfUrl);
    if (directRes.ok) {
      return await readResponsePdfWithProgress(directRes, onProgress);
    }
  } catch {
    // CORS or network error — try Capacitor native HTTP if on Android/iOS APK
  }

  // 3) Native Capacitor HTTP (bypasses WebView CORS on Android APK)
  if (isNativeApp()) {
    if (onProgress) onProgress(35, 0, 0);
    const bytes = await nativeHttpGetBytes(effectivePdfUrl);
    if (!hasPdfMagicBytes(bytes)) {
      throw new Error('Native HTTP payload is not a valid PDF');
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    if (onProgress) onProgress(95, copy.byteLength, copy.byteLength);
    return copy.buffer;
  }

  throw new Error('Could not fetch PDF document');
}

export async function saveBookOffline(
  book: LibraryBook,
  onProgress?: (pct: number, receivedBytes: number, totalBytes: number) => void
): Promise<OfflineBookMeta> {
  const effectivePdfUrl = await resolveEffectivePdfUrl(book);
  const buffer = await fetchPdfBufferResilient(effectivePdfUrl, book, false, onProgress);

  const meta: OfflineBookMeta = {
    book: { ...book, pdfUrl: effectivePdfUrl },
    sizeBytes: buffer.byteLength,
    savedAt: new Date().toISOString(),
    lastPage: getBookLastPage(book.id),
  };

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([META_STORE, PDF_STORE], 'readwrite');
    tx.objectStore(META_STORE).put(meta);
    tx.objectStore(PDF_STORE).put(buffer, book.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  if (onProgress) onProgress(100, buffer.byteLength, buffer.byteLength);
  return meta;
}

export async function removeOfflineBook(bookId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([META_STORE, PDF_STORE], 'readwrite');
    tx.objectStore(META_STORE).delete(bookId);
    tx.objectStore(PDF_STORE).delete(bookId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function downloadBookPdf(book: LibraryBook): Promise<void> {
  const safeName = makeSafeAsciiFilename(book.slug || book.title);
  const offlineBuf = await getOfflinePdfBuffer(book.id);

  if (offlineBuf) {
    const blob = new Blob([offlineBuf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return;
  }

  const effectivePdfUrl = await resolveEffectivePdfUrl(book);
  const buf = await fetchPdfBufferResilient(effectivePdfUrl, book, true);

  const blob = new Blob([buf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
