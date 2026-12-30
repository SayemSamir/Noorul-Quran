export interface ClientBookChapterMeta {
  n: number;
  name: string;
  first: number;
  last: number;
}

export interface ClientBookMeta {
  slug: string;
  bn: string;
  en: string;
  intro: string;
  total: number;
  chapters: ClientBookChapterMeta[];
}

export interface ClientSubjectChapterMeta {
  n: number;
  name: string;
  count: number;
}

export interface ClientSubjectMeta {
  slug: string;
  bn: string;
  en: string;
  total: number;
  chapters: ClientSubjectChapterMeta[];
}

export interface ClientHadithMetaPayload {
  books: ClientBookMeta[];
  subjects: ClientSubjectMeta[];
  totalHadiths: number;
}

export interface ClientHadithRecord {
  bookSlug: string;
  bookBn: string;
  bookEn: string;
  number: number;
  displayNumber?: string;
  arabic: string;
  narrator: string;
  bangla: string;
  grade: string;
  reference: string;
  explanation: string;
  sectionKey: string;
  section?: {
    label: string;
    title: string;
    prefaceArabic: string;
    prefaceBangla: string;
  };
}

type HadithTuple = [
  string,
  number,
  string,
  string,
  string,
  number,
  number,
  number,
  string,
  string?
];

type SectionTuple = [string, string, number];

interface BookBundleRaw {
  slug: string;
  book: {
    bn: string;
    en: string;
    intro: string;
    chapters: ClientBookChapterMeta[];
  };
  hadiths: HadithTuple[];
  sections: Record<string, SectionTuple>;
  prefs: string[];
  expl: string[];
  grades: string[];
  refs: string[];
}

interface IndexedBookBundle extends BookBundleRaw {
  byNumber: Map<number, HadithTuple>;
  prefaceCache: Map<number, { prefaceArabic: string; prefaceBangla: string }>;
}

interface SubjectRaw {
  slug: string;
  bn: string;
  en: string;
  total: number;
  chapters: Array<{
    n: number;
    name: string;
    refs: Array<[string, number]>;
  }>;
}

import { isNativeApp, nativeHttpGetBytes } from './apiBase';
import { decodeMaybeGzipText } from './gzipDecode';
import {
  deleteOfflineKeysByPrefix,
  getOfflineValue,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from './offlineStore';

async function fetchStaticGzipJson<T>(path: string): Promise<T> {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const candidates = [
    normalized,
    `.${normalized}`,
    normalized.replace(/^\/+/, ''),
    `${normalized}.gz`,
    `.${normalized}.gz`,
  ];
  let jsonText: string | null = null;

  for (const url of candidates) {
    try {
      const res = await fetch(url);
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || ct.includes('text/html')) continue;
      const ab = await res.arrayBuffer();
      if (!ab || ab.byteLength < 20) continue;
      const text = await decodeMaybeGzipText(ab);
      const trimmed = text.trimStart();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        jsonText = text;
        break;
      }
    } catch {
      // try next candidate
    }
  }

  const hasRemoteBase = Boolean((import.meta.env.VITE_API_BASE_URL ?? '').trim());
  if (!jsonText && isNativeApp() && hasRemoteBase) {
    try {
      const base = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
      const bytes = await nativeHttpGetBytes(`${base}${normalized}`);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const text = await decodeMaybeGzipText(copy.buffer);
      const trimmed = text.trimStart();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        jsonText = text;
      }
    } catch {
      // ignore
    }
  }

  if (!jsonText) {
    throw new Error(`Failed to load static Hadith JSON for ${path}`);
  }

  return JSON.parse(jsonText) as T;
}

function splitPreface(rawPref: string): { prefaceArabic: string; prefaceBangla: string } {
  const normalized = String(rawPref || '').replace(/\\n/g, '\n').trim();
  if (!normalized) return { prefaceArabic: '', prefaceBangla: '' };
  const parts = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    if (/[\u0600-\u06FF]/.test(parts[0])) {
      return { prefaceArabic: parts[0], prefaceBangla: parts.slice(1).join('\n\n') };
    }
    return { prefaceArabic: '', prefaceBangla: parts.join('\n\n') };
  }
  if (/[\u0600-\u06FF]/.test(normalized) && !/[\u0980-\u09FF]/.test(normalized)) {
    return { prefaceArabic: normalized, prefaceBangla: '' };
  }
  return { prefaceArabic: '', prefaceBangla: normalized };
}

function bnDigitsToAscii(s: string): string {
  const map: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return s.replace(/[০-৯]/g, (c) => map[c] ?? c);
}

function lowerBound(arr: HadithTuple[], target: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid][1] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function upperBound(arr: HadithTuple[], target: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid][1] <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

let cachedMeta: ClientHadithMetaPayload | null = null;
let metaPromise: Promise<ClientHadithMetaPayload> | null = null;

let cachedSubjects: SubjectRaw[] | null = null;
let subjectsPromise: Promise<SubjectRaw[]> | null = null;

const bookCache = new Map<string, IndexedBookBundle>();
const bookInflight = new Map<string, Promise<IndexedBookBundle>>();

export async function fetchClientHadithMeta(): Promise<ClientHadithMetaPayload> {
  if (cachedMeta) return cachedMeta;
  if (metaPromise) return metaPromise;

  metaPromise = (async () => {
    const idbMeta = await getOfflineValue<ClientHadithMetaPayload>('hadith_books', '__meta__');
    if (idbMeta && Array.isArray(idbMeta.books) && idbMeta.books.length > 0) {
      cachedMeta = idbMeta;
      return idbMeta;
    }
    let data: ClientHadithMetaPayload | null = null;
    try {
      data = await fetchStaticGzipJson<ClientHadithMetaPayload>('/data/hadith/meta.json');
    } catch {
      data = await fetchStaticGzipJson<ClientHadithMetaPayload>('/data/hadith/meta.json.gz');
    }
    if (!data || !Array.isArray(data?.books) || data.books.length === 0) {
      throw new Error('Empty static Hadith meta');
    }
    cachedMeta = data;
    void setOfflineValue('hadith_books', '__meta__', data);
    return data;
  })().finally(() => {
    metaPromise = null;
  });

  return metaPromise;
}

async function fetchClientSubjectsFull(): Promise<SubjectRaw[]> {
  if (cachedSubjects) return cachedSubjects;
  if (subjectsPromise) return subjectsPromise;

  subjectsPromise = (async () => {
    const idbSubjects = await getOfflineValue<SubjectRaw[]>('hadith_books', '__subjects__');
    if (Array.isArray(idbSubjects) && idbSubjects.length > 0) {
      cachedSubjects = idbSubjects;
      return idbSubjects;
    }
    let list: SubjectRaw[] | null = null;
    try {
      list = await fetchStaticGzipJson<SubjectRaw[]>('/data/hadith/subjects.json');
    } catch {
      list = await fetchStaticGzipJson<SubjectRaw[]>('/data/hadith/subjects.json.gz');
    }
    cachedSubjects = Array.isArray(list) ? list : [];
    if (cachedSubjects.length > 0) {
      void setOfflineValue('hadith_books', '__subjects__', cachedSubjects);
    }
    return cachedSubjects;
  })().finally(() => {
    subjectsPromise = null;
  });

  return subjectsPromise;
}

function indexBookBundle(raw: BookBundleRaw): IndexedBookBundle {
  const byNumber = new Map<number, HadithTuple>();
  for (const h of raw.hadiths) {
    byNumber.set(h[1], h);
  }
  return {
    ...raw,
    byNumber,
    prefaceCache: new Map(),
  };
}

async function loadClientBookBundle(slug: string): Promise<IndexedBookBundle> {
  const existing = bookCache.get(slug);
  if (existing) return existing;
  const inflight = bookInflight.get(slug);
  if (inflight) return inflight;

  const p = (async () => {
    // 1. Check persistent IndexedDB cache first (instant offline on mobile/tablet/desktop/PWA!)
    const idbRaw = await getOfflineValue<BookBundleRaw>('hadith_books', `book:${slug}`);
    let raw: BookBundleRaw | null = idbRaw && Array.isArray(idbRaw.hadiths) ? idbRaw : null;

    // 2. Otherwise fetch local bundled plain JSON (APK/web) with .gz fallback, then persist in IndexedDB
    if (!raw) {
      const safeSlug = encodeURIComponent(slug);
      try {
        raw = await fetchStaticGzipJson<BookBundleRaw>(`/data/hadith/books/${safeSlug}.json`);
      } catch {
        raw = await fetchStaticGzipJson<BookBundleRaw>(`/data/hadith/books/${safeSlug}.json.gz`);
      }
      if (raw && Array.isArray(raw.hadiths)) {
        void setOfflineValue('hadith_books', `book:${slug}`, raw);
      }
    }

    if (!raw || !Array.isArray(raw.hadiths)) {
      throw new Error(`Could not load Hadith book: ${slug}`);
    }
    const indexed = indexBookBundle(raw);
    if (bookCache.size >= 14) {
      const oldest = bookCache.keys().next().value;
      if (oldest && oldest !== 'bukhari') bookCache.delete(oldest);
    }
    bookCache.set(slug, indexed);
    return indexed;
  })().finally(() => {
    bookInflight.delete(slug);
  });

  bookInflight.set(slug, p);
  return p;
}

export interface HadithOfflineStats {
  cachedSlugs: string[];
  cachedBooks: number;
  totalBooks: number;
  hasMeta: boolean;
  hasSubjects: boolean;
  isComplete: boolean;
}

export async function getHadithOfflineStats(): Promise<HadithOfflineStats> {
  const keys = await listOfflineKeys('hadith_books');
  const cachedSlugs = keys
    .filter((k) => k.startsWith('book:'))
    .map((k) => k.slice('book:'.length));
  let totalBooks = 25;
  try {
    const meta = cachedMeta ?? (await getOfflineValue<ClientHadithMetaPayload>('hadith_books', '__meta__'));
    if (meta?.books?.length) totalBooks = meta.books.length;
  } catch {
    // keep default 25
  }
  return {
    cachedSlugs,
    cachedBooks: cachedSlugs.length,
    totalBooks,
    hasMeta: keys.includes('__meta__'),
    hasSubjects: keys.includes('__subjects__'),
    isComplete: cachedSlugs.length >= totalBooks && totalBooks > 0,
  };
}

export async function downloadSingleHadithBookOffline(slug: string): Promise<boolean> {
  try {
    void requestPersistentStorage();
    const safeSlug = encodeURIComponent(slug);
    let raw: BookBundleRaw | null = null;
    try {
      raw = await fetchStaticGzipJson<BookBundleRaw>(`/data/hadith/books/${safeSlug}.json`);
    } catch {
      raw = await fetchStaticGzipJson<BookBundleRaw>(`/data/hadith/books/${safeSlug}.json.gz`);
    }
    if (!raw || !Array.isArray(raw.hadiths)) return false;
    return await setOfflineValue('hadith_books', `book:${slug}`, raw);
  } catch {
    return false;
  }
}

export async function downloadAllHadithBooksOffline(
  onProgress?: (p: { done: number; total: number; currentBook: string; skipped: number }) => void,
  signal?: AbortSignal
): Promise<HadithOfflineStats> {
  void requestPersistentStorage();
  const meta = await fetchClientHadithMeta();
  await fetchClientSubjectsFull().catch(() => []);

  const keys = new Set(
    (await listOfflineKeys('hadith_books'))
      .filter((k) => k.startsWith('book:'))
      .map((k) => k.slice('book:'.length))
  );

  const books = meta.books;
  let done = 0;
  let skipped = 0;
  const todo: ClientBookMeta[] = [];
  for (const b of books) {
    if (keys.has(b.slug)) {
      done += 1;
      skipped += 1;
    } else {
      todo.push(b);
    }
  }
  onProgress?.({ done, total: books.length, currentBook: todo[0]?.bn || '', skipped });

  const BATCH = 2;
  for (let i = 0; i < todo.length; i += BATCH) {
    if (signal?.aborted) break;
    const batch = todo.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async (b) => {
        await downloadSingleHadithBookOffline(b.slug);
        done += 1;
        onProgress?.({ done, total: books.length, currentBook: b.bn, skipped });
      })
    );
  }

  return getHadithOfflineStats();
}

export async function clearHadithOfflineCache(): Promise<void> {
  await deleteOfflineKeysByPrefix('hadith_books', 'book:');
  bookCache.clear();
}

function hydrateFromBundle(
  bundle: IndexedBookBundle,
  h: HadithTuple,
  includeSection: boolean
): ClientHadithRecord {
  const [slug, num, arabic, narrator, bangla, explIdx, gradeIdx, refIdx, sectionKey, displayLabel] = h;
  const item: ClientHadithRecord = {
    bookSlug: slug,
    bookBn: bundle.book?.bn ?? slug,
    bookEn: bundle.book?.en ?? slug,
    number: num,
    ...(displayLabel ? { displayNumber: displayLabel } : {}),
    arabic: arabic || '',
    narrator: narrator || '',
    bangla: bangla || '',
    grade: gradeIdx >= 0 ? bundle.grades[gradeIdx] ?? '' : '',
    reference: refIdx >= 0 ? bundle.refs[refIdx] ?? '' : '',
    explanation: explIdx >= 0 ? bundle.expl[explIdx] ?? '' : '',
    sectionKey: String(sectionKey ?? ''),
  };

  if (includeSection && sectionKey) {
    const sec = bundle.sections?.[String(sectionKey)];
    if (sec) {
      const prefIdx = sec[2];
      let pref = { prefaceArabic: '', prefaceBangla: '' };
      if (prefIdx >= 0) {
        const cached = bundle.prefaceCache.get(prefIdx);
        if (cached) {
          pref = cached;
        } else {
          pref = splitPreface(bundle.prefs[prefIdx] ?? '');
          bundle.prefaceCache.set(prefIdx, pref);
        }
      }
      item.section = {
        label: sec[0] || '',
        title: sec[1] || '',
        prefaceArabic: pref.prefaceArabic,
        prefaceBangla: pref.prefaceBangla,
      };
    }
  }

  return item;
}

export async function getClientBookChapterHadiths(
  slug: string,
  chapterNo: number,
  page: number,
  limit: number
) {
  const bundle = await loadClientBookBundle(slug);
  const chapters = bundle.book.chapters || [];
  const chapter = chapters.find((c) => c.n === chapterNo) ?? chapters[0];
  if (!chapter) throw new Error('Chapter not found');

  const list = bundle.hadiths;
  const lo = lowerBound(list, chapter.first);
  const hi = upperBound(list, chapter.last);
  const total = Math.max(0, hi - lo);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = lo + (safePage - 1) * limit;
  const end = Math.min(hi, start + limit);

  const items: ClientHadithRecord[] = [];
  for (let i = start; i < end; i++) {
    items.push(hydrateFromBundle(bundle, list[i], true));
  }

  return {
    items,
    total,
    page: safePage,
    totalPages,
  };
}

export async function getClientSubjectChapterHadiths(
  subjectSlug: string,
  chapterNo: number,
  page: number,
  limit: number
) {
  const subjects = await fetchClientSubjectsFull();
  const subject = subjects.find((s) => s.slug === subjectSlug);
  const chapter = subject?.chapters.find((c) => c.n === chapterNo);
  if (!chapter) throw new Error('Subject chapter not found');

  const refs = chapter.refs || [];
  const total = refs.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  const end = Math.min(total, start + limit);

  const pageRefs = refs.slice(start, end);
  const neededSlugs = Array.from(new Set(pageRefs.map(([bSlug]) => bSlug)));
  const bundles = await Promise.all(
    neededSlugs.map((bSlug) => loadClientBookBundle(bSlug).catch(() => null))
  );
  const bundleMap = new Map<string, IndexedBookBundle>();
  neededSlugs.forEach((bSlug, idx) => {
    const b = bundles[idx];
    if (b) bundleMap.set(bSlug, b);
  });

  const items: ClientHadithRecord[] = [];
  for (const [bSlug, hNum] of pageRefs) {
    const bundle = bundleMap.get(bSlug);
    const tuple = bundle?.byNumber.get(hNum);
    if (bundle && tuple) {
      items.push(hydrateFromBundle(bundle, tuple, false));
    }
  }

  return {
    items,
    total,
    page: safePage,
    totalPages,
  };
}

export async function searchClientHadiths(
  queryRaw: string,
  bookSlug: string,
  limit: number
): Promise<{ items: ClientHadithRecord[]; total: number }> {
  const trimmed = queryRaw.trim();
  if (!trimmed) return { items: [], total: 0 };
  const hasAsciiLetter = /[a-zA-Z]/.test(trimmed);
  const qLower = hasAsciiLetter ? trimmed.toLowerCase() : trimmed;
  const qAsciiNum = bnDigitsToAscii(trimmed);
  const isPureNumber = /^\d+$/.test(qAsciiNum);
  const targetNum = isPureNumber ? Number(qAsciiNum) : -1;

  const meta = await fetchClientHadithMeta();
  const targetSlugs =
    bookSlug && bookSlug !== 'all' ? [bookSlug] : meta.books.map((b) => b.slug);

  const matches: ClientHadithRecord[] = [];
  let total = 0;

  // Scan cached books first, then load remaining books in small batches
  const batchSize = 4;
  for (let i = 0; i < targetSlugs.length; i += batchSize) {
    const batch = targetSlugs.slice(i, i + batchSize);
    const loaded = await Promise.all(
      batch.map((slug) => loadClientBookBundle(slug).catch(() => null))
    );
    for (const bundle of loaded) {
      if (!bundle) continue;
      for (let k = 0; k < bundle.hadiths.length; k++) {
        const h = bundle.hadiths[k];
        let hit = false;
        if (isPureNumber) {
          hit =
            h[1] === targetNum ||
            (Boolean(h[9]) && bnDigitsToAscii(String(h[9])).endsWith(` ${qAsciiNum}`));
        } else if (hasAsciiLetter) {
          hit =
            (Boolean(h[4]) && h[4].toLowerCase().includes(qLower)) ||
            (Boolean(h[3]) && h[3].toLowerCase().includes(qLower)) ||
            (Boolean(h[2]) && h[2].includes(trimmed));
        } else {
          hit =
            (Boolean(h[4]) && h[4].includes(trimmed)) ||
            (Boolean(h[3]) && h[3].includes(trimmed)) ||
            (Boolean(h[2]) && h[2].includes(trimmed));
        }
        if (hit) {
          total++;
          if (matches.length < limit) {
            matches.push(hydrateFromBundle(bundle, h, false));
          }
        }
      }
    }
    if (matches.length >= limit && bookSlug === 'all' && total >= limit * 2) {
      break;
    }
  }

  return { items: matches, total };
}
