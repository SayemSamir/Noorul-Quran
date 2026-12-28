import type { LibraryBook, OfflineBookMeta } from '../types';
import { apiUrl } from './apiBase';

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

function hasPdfMagicBytes(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 5) return false;
  const bytes = new Uint8Array(buffer, 0, 5);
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
  return apiUrl(`/api/library/cover?url=${encodeURIComponent(coverUrl)}`);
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

async function resolveEffectivePdfUrl(book: LibraryBook): Promise<string> {
  if (book.source === 'dawateislami' && book.slug) {
    try {
      const r = await fetch(
        apiUrl(
          `/api/library/di/resolve?lang=${encodeURIComponent(book.languageCode)}&slug=${encodeURIComponent(book.slug)}&url=${encodeURIComponent(book.pdfUrl)}`
        )
      );
      if (r.ok) {
        const data = (await r.json()) as { pdfUrl?: string };
        if (data.pdfUrl) return data.pdfUrl;
      }
    } catch {
      // fall back to book.pdfUrl
    }
  }
  return book.pdfUrl;
}

export async function saveBookOffline(
  book: LibraryBook,
  onProgress?: (pct: number, receivedBytes: number, totalBytes: number) => void
): Promise<OfflineBookMeta> {
  const effectivePdfUrl = await resolveEffectivePdfUrl(book);
  const proxyUrl = buildPdfProxyUrl(effectivePdfUrl, book.slug || book.title, false);
  const res = await fetch(proxyUrl);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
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
  const res = await fetch(buildPdfProxyUrl(effectivePdfUrl, book.slug || book.title, true));
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const buf = await res.arrayBuffer();
  if (!hasPdfMagicBytes(buf)) {
    throw new Error('Invalid PDF response');
  }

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
