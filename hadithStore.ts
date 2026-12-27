import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export interface HadithBookChapterMeta {
  n: number;
  name: string;
  first: number;
  last: number;
}

export interface HadithBookRaw {
  bn: string;
  en: string;
  intro: string;
  chapters: HadithBookChapterMeta[];
}

/** [bookSlug, hadithNum, arabic, narrator, bangla, explIdx, gradeIdx, refIdx, sectionKey, displayLabel?] */
export type HadithTuple = [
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

export interface SubjectChapterRaw {
  n: number;
  name: string;
  refs: Array<[string, number]>;
}

export interface SubjectRaw {
  slug: string;
  bn: string;
  en: string;
  total: number;
  chapters: SubjectChapterRaw[];
}

/** [label, title, prefIdx] */
export type SectionTuple = [string, string, number];

interface HadithFullData {
  books: Record<string, HadithBookRaw>;
  hadiths: HadithTuple[];
  subjects: SubjectRaw[];
  expl: string[];
  grades: string[];
  refs: string[];
  sections: Record<string, Record<string, SectionTuple>>;
  prefs: string[];
}

export interface HydratedHadith {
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

export interface CachedPayload {
  json: Buffer;
  gzip: Buffer;
}

interface IndexedStore {
  raw: HadithFullData;
  bookCounts: Map<string, number>;
  bookHadiths: Map<string, HadithTuple[]>;
  byKey: Map<string, HadithTuple>;
  prefaceCache: Map<number, { prefaceArabic: string; prefaceBangla: string }>;
  responseCache: Map<string, CachedPayload>;
  metaPayload: {
    books: Array<{
      slug: string;
      bn: string;
      en: string;
      intro: string;
      total: number;
      chapters: HadithBookChapterMeta[];
    }>;
    subjects: Array<{
      slug: string;
      bn: string;
      en: string;
      total: number;
      chapters: Array<{ n: number; name: string; count: number }>;
    }>;
    totalHadiths: number;
  };
  metaJsonBuffer: Buffer;
  metaGzipBuffer: Buffer;
  metaEtag: string;
}

const MAX_RESPONSE_CACHE = 220;

let storePromise: Promise<IndexedStore> | null = null;
let loadedStore: IndexedStore | null = null;

function gzipAsync(buf: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    zlib.gzip(buf, { level: 6 }, (err, res) => (err ? reject(err) : resolve(res)));
  });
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

/** Binary search lower bound (first index where arr[i][1] >= target) */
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

/** Binary search upper bound (first index where arr[i][1] > target) */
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

function setBoundedCache(cache: Map<string, CachedPayload>, key: string, value: CachedPayload) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  if (cache.size > MAX_RESPONSE_CACHE) {
    const firstKey = cache.keys().next().value;
    if (firstKey !== undefined) cache.delete(firstKey);
  }
}

export async function getHadithStore(rootDir: string): Promise<IndexedStore> {
  if (loadedStore) return loadedStore;
  if (storePromise) return storePromise;

  storePromise = (async () => {
    const t0 = Date.now();
    const filePath = path.join(rootDir, 'data', 'hadithfull.json.gz');
    const gzBuf = await fs.promises.readFile(filePath);
    const jsonBuf = await new Promise<Buffer>((resolve, reject) => {
      zlib.gunzip(gzBuf, (err, res) => (err ? reject(err) : resolve(res)));
    });
    const raw = JSON.parse(jsonBuf.toString('utf8')) as HadithFullData;

    const bookCounts = new Map<string, number>();
    const bookHadiths = new Map<string, HadithTuple[]>();
    const byKey = new Map<string, HadithTuple>();

    for (const h of raw.hadiths) {
      const slug = h[0];
      bookCounts.set(slug, (bookCounts.get(slug) ?? 0) + 1);
      let list = bookHadiths.get(slug);
      if (!list) {
        list = [];
        bookHadiths.set(slug, list);
      }
      list.push(h);
      byKey.set(`${slug}:${h[1]}`, h);
    }

    // Sort each book's array by hadith number so chapter lookups are O(log N) binary searches
    for (const list of bookHadiths.values()) {
      list.sort((a, b) => a[1] - b[1]);
    }

    const books = Object.entries(raw.books).map(([slug, b]) => ({
      slug,
      bn: b.bn,
      en: b.en,
      intro: b.intro || '',
      total: bookCounts.get(slug) ?? 0,
      chapters: b.chapters || [],
    }));

    const subjects = (raw.subjects || []).map((s) => ({
      slug: s.slug,
      bn: s.bn,
      en: s.en,
      total: s.total,
      chapters: (s.chapters || []).map((c) => ({
        n: c.n,
        name: c.name,
        count: c.refs?.length ?? 0,
      })),
    }));

    const metaPayload = {
      books,
      subjects,
      totalHadiths: raw.hadiths.length,
    };
    const metaJsonBuffer = Buffer.from(JSON.stringify(metaPayload), 'utf8');
    const metaGzipBuffer = await gzipAsync(metaJsonBuffer);
    const metaEtag = `"hadith-meta-${crypto
      .createHash('sha1')
      .update(metaJsonBuffer)
      .digest('hex')
      .slice(0, 12)}"`;

    const store: IndexedStore = {
      raw,
      bookCounts,
      bookHadiths,
      byKey,
      prefaceCache: new Map(),
      responseCache: new Map(),
      metaPayload,
      metaJsonBuffer,
      metaGzipBuffer,
      metaEtag,
    };

    // Pre-cache Bukhari chapter 1 page 1 so the default Hadith view responds in <0.5ms
    await getCachedJsonResponse(store, 'book:bukhari:1:1:30', () =>
      getBookChapterHadiths(store, 'bukhari', 1, 1, 30)
    );

    loadedStore = store;
    console.log(
      `Hadith store warmed in ${Date.now() - t0}ms (${raw.hadiths.length} hadiths, ${books.length} books)`
    );
    return store;
  })().catch((err) => {
    storePromise = null;
    throw err;
  });

  return storePromise;
}

export async function getCachedJsonResponse(
  store: IndexedStore,
  cacheKey: string,
  compute: () => unknown | null
): Promise<CachedPayload | null> {
  const existing = store.responseCache.get(cacheKey);
  if (existing) {
    // Refresh LRU position
    store.responseCache.delete(cacheKey);
    store.responseCache.set(cacheKey, existing);
    return existing;
  }
  const data = compute();
  if (data === null || data === undefined) return null;
  const json = Buffer.from(JSON.stringify(data), 'utf8');
  const gzip = await gzipAsync(json);
  const payload = { json, gzip };
  setBoundedCache(store.responseCache, cacheKey, payload);
  return payload;
}

function getParsedPreface(
  store: IndexedStore,
  prefIdx: number
): { prefaceArabic: string; prefaceBangla: string } {
  if (prefIdx < 0) return { prefaceArabic: '', prefaceBangla: '' };
  const cached = store.prefaceCache.get(prefIdx);
  if (cached) return cached;
  const parsed = splitPreface(store.raw.prefs[prefIdx] ?? '');
  store.prefaceCache.set(prefIdx, parsed);
  return parsed;
}

function hydrate(store: IndexedStore, h: HadithTuple, includeSection: boolean): HydratedHadith {
  const [slug, num, arabic, narrator, bangla, explIdx, gradeIdx, refIdx, sectionKey, displayLabel] = h;
  const book = store.raw.books[slug];
  const item: HydratedHadith = {
    bookSlug: slug,
    bookBn: book?.bn ?? slug,
    bookEn: book?.en ?? slug,
    number: num,
    ...(displayLabel ? { displayNumber: displayLabel } : {}),
    arabic: arabic || '',
    narrator: narrator || '',
    bangla: bangla || '',
    grade: gradeIdx >= 0 ? store.raw.grades[gradeIdx] ?? '' : '',
    reference: refIdx >= 0 ? store.raw.refs[refIdx] ?? '' : '',
    explanation: explIdx >= 0 ? store.raw.expl[explIdx] ?? '' : '',
    sectionKey: String(sectionKey ?? ''),
  };

  if (includeSection && sectionKey) {
    const sec = store.raw.sections[slug]?.[String(sectionKey)];
    if (sec) {
      const { prefaceArabic, prefaceBangla } = getParsedPreface(store, sec[2]);
      item.section = {
        label: sec[0] || '',
        title: sec[1] || '',
        prefaceArabic,
        prefaceBangla,
      };
    }
  }
  return item;
}

export function getBookChapterHadiths(
  store: IndexedStore,
  slug: string,
  chapterNo: number,
  page: number,
  limit: number
) {
  const book = store.raw.books[slug];
  if (!book) return null;
  const chapter = book.chapters.find((c) => c.n === chapterNo) ?? book.chapters[0];
  if (!chapter) return null;

  const list = store.bookHadiths.get(slug) ?? [];
  const lo = lowerBound(list, chapter.first);
  const hi = upperBound(list, chapter.last);
  const total = Math.max(0, hi - lo);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = lo + (safePage - 1) * limit;
  const end = Math.min(hi, start + limit);

  const items: HydratedHadith[] = [];
  for (let i = start; i < end; i++) {
    items.push(hydrate(store, list[i], true));
  }

  return {
    book: { slug, bn: book.bn, en: book.en, intro: book.intro || '' },
    chapter,
    total,
    page: safePage,
    limit,
    totalPages,
    items,
  };
}

export function getSubjectChapterHadiths(
  store: IndexedStore,
  subjectSlug: string,
  chapterNo: number,
  page: number,
  limit: number
) {
  const subject = store.raw.subjects.find((s) => s.slug === subjectSlug);
  if (!subject) return null;
  const chapter = subject.chapters.find((c) => c.n === chapterNo);
  if (!chapter) return null;

  const refs = chapter.refs || [];
  const resolved: HadithTuple[] = [];
  for (let i = 0; i < refs.length; i++) {
    const [bSlug, hNum] = refs[i];
    const found = store.byKey.get(`${bSlug}:${hNum}`);
    if (found) resolved.push(found);
  }

  const total = resolved.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  const end = Math.min(total, start + limit);

  const items: HydratedHadith[] = [];
  for (let i = start; i < end; i++) {
    items.push(hydrate(store, resolved[i], false));
  }

  return {
    subject: { slug: subject.slug, bn: subject.bn, en: subject.en, total: subject.total },
    chapter: { n: chapter.n, name: chapter.name, count: total },
    total,
    page: safePage,
    limit,
    totalPages,
    items,
  };
}

export function searchAllHadiths(
  store: IndexedStore,
  queryRaw: string,
  bookSlug: string,
  limit: number
) {
  const trimmed = queryRaw.trim();
  if (!trimmed) return { items: [], total: 0, query: '' };
  const hasAsciiLetter = /[a-zA-Z]/.test(trimmed);
  const qLower = hasAsciiLetter ? trimmed.toLowerCase() : trimmed;
  const qAsciiNum = bnDigitsToAscii(trimmed);
  const isPureNumber = /^\d+$/.test(qAsciiNum);
  const targetNum = isPureNumber ? Number(qAsciiNum) : -1;

  const sourceList =
    bookSlug && bookSlug !== 'all'
      ? store.bookHadiths.get(bookSlug) ?? []
      : store.raw.hadiths;

  const matches: HydratedHadith[] = [];
  let total = 0;

  for (let i = 0; i < sourceList.length; i++) {
    const h = sourceList[i];
    let hit = false;
    if (isPureNumber) {
      hit = h[1] === targetNum || (Boolean(h[9]) && bnDigitsToAscii(String(h[9])).endsWith(` ${qAsciiNum}`));
    } else if (hasAsciiLetter) {
      hit =
        (Boolean(h[4]) && h[4].toLowerCase().includes(qLower)) ||
        (Boolean(h[3]) && h[3].toLowerCase().includes(qLower)) ||
        (Boolean(h[2]) && h[2].includes(trimmed));
    } else {
      // Bangla & Arabic are caseless — skip expensive toLowerCase() allocations
      hit =
        (Boolean(h[4]) && h[4].includes(trimmed)) ||
        (Boolean(h[3]) && h[3].includes(trimmed)) ||
        (Boolean(h[2]) && h[2].includes(trimmed));
    }
    if (hit) {
      total++;
      if (matches.length < limit) {
        matches.push(hydrate(store, h, false));
      }
    }
  }

  return { items: matches, total, query: trimmed };
}
