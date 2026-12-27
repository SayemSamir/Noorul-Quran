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

/** [bookSlug, hadithNum, arabic, narrator, bangla, explIdx, gradeIdx, refIdx, sectionKey] */
export type HadithTuple = [
  string,
  number,
  string,
  string,
  string,
  number,
  number,
  number,
  string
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

interface IndexedStore {
  raw: HadithFullData;
  bookCounts: Map<string, number>;
  bookHadiths: Map<string, HadithTuple[]>;
  byKey: Map<string, HadithTuple>;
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
}

let storePromise: Promise<IndexedStore> | null = null;
let loadedStore: IndexedStore | null = null;

function splitPreface(rawPref: string): { prefaceArabic: string; prefaceBangla: string } {
  const normalized = String(rawPref || '').replace(/\\n/g, '\n').trim();
  if (!normalized) return { prefaceArabic: '', prefaceBangla: '' };
  const parts = normalized.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    // Check if first chunk contains Arabic characters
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

export async function getHadithStore(rootDir: string): Promise<IndexedStore> {
  if (loadedStore) return loadedStore;
  if (storePromise) return storePromise;

  storePromise = (async () => {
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
      const list = bookHadiths.get(slug);
      if (list) list.push(h);
      else bookHadiths.set(slug, [h]);
      byKey.set(`${slug}:${h[1]}`, h);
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

    const store: IndexedStore = {
      raw,
      bookCounts,
      bookHadiths,
      byKey,
      metaPayload: {
        books,
        subjects,
        totalHadiths: raw.hadiths.length,
      },
    };
    loadedStore = store;
    return store;
  })().catch((err) => {
    storePromise = null;
    throw err;
  });

  return storePromise;
}

function hydrate(store: IndexedStore, h: HadithTuple, includeSection: boolean): HydratedHadith {
  const [slug, num, arabic, narrator, bangla, explIdx, gradeIdx, refIdx, sectionKey] = h;
  const book = store.raw.books[slug];
  const item: HydratedHadith = {
    bookSlug: slug,
    bookBn: book?.bn ?? slug,
    bookEn: book?.en ?? slug,
    number: num,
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
      const prefText = sec[2] >= 0 ? store.raw.prefs[sec[2]] ?? '' : '';
      const { prefaceArabic, prefaceBangla } = splitPreface(prefText);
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
  const filtered = list.filter((h) => h[1] >= chapter.first && h[1] <= chapter.last);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  const slice = filtered.slice(start, start + limit);

  return {
    book: { slug, bn: book.bn, en: book.en, intro: book.intro || '' },
    chapter,
    total,
    page: safePage,
    limit,
    totalPages,
    items: slice.map((h) => hydrate(store, h, true)),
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

  const resolved: HadithTuple[] = [];
  for (const [bSlug, hNum] of chapter.refs) {
    const found = store.byKey.get(`${bSlug}:${hNum}`);
    if (found) resolved.push(found);
  }

  const total = resolved.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  const slice = resolved.slice(start, start + limit);

  return {
    subject: { slug: subject.slug, bn: subject.bn, en: subject.en, total: subject.total },
    chapter: { n: chapter.n, name: chapter.name, count: total },
    total,
    page: safePage,
    limit,
    totalPages,
    items: slice.map((h) => hydrate(store, h, false)),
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
  const qLower = trimmed.toLowerCase();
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
    const hit = isPureNumber
      ? h[1] === targetNum
      : (h[4] && h[4].toLowerCase().includes(qLower)) ||
        (h[3] && h[3].toLowerCase().includes(qLower)) ||
        (h[2] && h[2].includes(trimmed));
    if (hit) {
      total++;
      if (matches.length < limit) {
        matches.push(hydrate(store, h, false));
      }
    }
  }

  return { items: matches, total, query: trimmed };
}
