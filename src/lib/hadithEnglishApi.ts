import { getOfflineValue, setOfflineValue } from './offlineStore';

export interface EnglishHadithGrade {
  name: string;
  grade: string;
}

export interface EnglishHadithEntry {
  text: string;
  grades: EnglishHadithGrade[];
  reference?: { book?: number; hadith?: number };
  sourceLabel: string;
  translator: string;
}

interface EditionConfig {
  edition: string;
  sourceLabel: string;
  translator: string;
}

/**
 * Verified authentic English Hadith editions available from
 * cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/
 * Books NOT listed here do NOT have a verified English edition from this source,
 * so the UI clearly informs the user rather than fabricating translations.
 */
const VERIFIED_ENGLISH_EDITIONS: Record<string, EditionConfig> = {
  bukhari: {
    edition: 'eng-bukhari',
    sourceLabel: 'Sahih al-Bukhari (Fawaz Ahmed Hadith API)',
    translator: 'Dr. Muhammad Muhsin Khan',
  },
  muslim: {
    edition: 'eng-muslim',
    sourceLabel: 'Sahih Muslim (Fawaz Ahmed Hadith API)',
    translator: 'Abdul Hamid Siddiqui',
  },
  'abu-dawud': {
    edition: 'eng-abudawud',
    sourceLabel: 'Sunan Abi Dawud (Fawaz Ahmed Hadith API)',
    translator: 'English Edition (Sunnah.com reference numbering)',
  },
  tirmidhi: {
    edition: 'eng-tirmidhi',
    sourceLabel: "Jami' at-Tirmidhi (Fawaz Ahmed Hadith API)",
    translator: 'English Edition (Sunnah.com reference numbering)',
  },
  nasai: {
    edition: 'eng-nasai',
    sourceLabel: "Sunan an-Nasa'i (Fawaz Ahmed Hadith API)",
    translator: 'English Edition (Sunnah.com reference numbering)',
  },
  'ibn-majah': {
    edition: 'eng-ibnmajah',
    sourceLabel: 'Sunan Ibn Majah (Fawaz Ahmed Hadith API)',
    translator: 'English Edition (Sunnah.com reference numbering)',
  },
  'muwatta-malik': {
    edition: 'eng-malik',
    sourceLabel: 'Muwatta Malik (Fawaz Ahmed Hadith API)',
    translator: 'English Edition',
  },
  '40-hadith': {
    edition: 'eng-nawawi',
    sourceLabel: '40 Hadith an-Nawawi (Fawaz Ahmed Hadith API)',
    translator: 'Imam Nawawi Collection',
  },
};

const API_BASE = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';
const IDB_STORE = 'hadith_books';
const IDB_PREFIX = 'en_hadith_v1:';

const memoryCache = new Map<string, EnglishHadithEntry | null>();

export function hasEnglishHadithEdition(bookSlug: string): boolean {
  return Boolean(VERIFIED_ENGLISH_EDITIONS[bookSlug]);
}

export function getEnglishEditionMeta(bookSlug: string): EditionConfig | null {
  return VERIFIED_ENGLISH_EDITIONS[bookSlug] ?? null;
}

/**
 * Pure terminological translation of standard Hadith authenticity labels.
 * Never alters the underlying scholarly ruling.
 */
export function translateHadithGradeToEn(bnGrade: string): string {
  const g = bnGrade.trim();
  const map: Record<string, string> = {
    'সহিহ হাদিস': 'Sahih',
    'সহীহ হাদিস': 'Sahih',
    'সহিহ': 'Sahih',
    'সহীহ': 'Sahih',
    'নির্ণীত নয়': 'Ungraded',
    'নির্ণীত নয়': 'Ungraded',
    'হাসান সহিহ': 'Hasan Sahih',
    'হাসান সহীহ': 'Hasan Sahih',
    'দুর্বল হাদিস': "Da'if (Weak)",
    'দুর্বল': "Da'if (Weak)",
    'হাসান হাদিস': 'Hasan',
    'হাসান': 'Hasan',
    'শায': 'Shadh',
    'সহিহ লিগাইরিহি': 'Sahih li-Ghayrihi',
    'মুনকার': 'Munkar',
    'দুর্বল মুনকার': "Da'if Munkar",
    'সহিহ মাওকুফ': 'Sahih Mawquf',
    'সহিহ মারফু': "Sahih Marfu'",
    'সহিহ মাকতু': "Sahih Maqtu'",
    'দুর্বল মাওকুফ': "Da'if Mawquf",
    'হাসান লিগাইরিহি': 'Hasan li-Ghayrihi',
    'সহিহ মুতওয়াতির': 'Sahih Mutawatir',
    'সহিহ মুতাওয়াতির': 'Sahih Mutawatir',
    'দুর্বল শায': "Da'if Shadh",
    'দুর্বল মাকতু': "Da'if Maqtu'",
    'দুর্বল মুরসাল': "Da'if Mursal",
    'হাসান মাওকুফ': 'Hasan Mawquf',
    'হাসান মাকতু': "Hasan Maqtu'",
    'খুবই দুর্বল': "Da'if Jiddan (Very Weak)",
    'মাক্বতু': "Maqtu'",
    'মাকতু': "Maqtu'",
    'সহিহ মওকুফ শায': 'Sahih Mawquf Shadh',
    'শায মাকতু': "Shadh Maqtu'",
    'মাকতু মারফুজ': "Maqtu' Marfu'",
    'দুর্বল মারফু': "Da'if Marfu'",
    'দুর্বল মুযতারিব': "Da'if Mudtarib",
    'জাল হাদিস': "Mawdu' (Fabricated)",
    'জাল': "Mawdu' (Fabricated)",
    'অন্যান্য': 'Other',
  };
  return map[g] ?? g;
}

export type EnglishHadithFetchResult =
  | { status: 'ok'; entry: EnglishHadithEntry }
  | { status: 'missing' }
  | { status: 'error' };

const inflightResultMap = new Map<string, Promise<EnglishHadithFetchResult>>();

export async function fetchEnglishHadithResult(
  bookSlug: string,
  hadithNumber: number
): Promise<EnglishHadithFetchResult> {
  const cfg = VERIFIED_ENGLISH_EDITIONS[bookSlug];
  if (!cfg || !Number.isInteger(hadithNumber) || hadithNumber < 1) {
    return { status: 'missing' };
  }
  const cacheKey = `${bookSlug}:${hadithNumber}`;
  if (memoryCache.has(cacheKey)) {
    const cached = memoryCache.get(cacheKey);
    return cached ? { status: 'ok', entry: cached } : { status: 'missing' };
  }
  const pending = inflightResultMap.get(cacheKey);
  if (pending) return pending;

  const task = (async (): Promise<EnglishHadithFetchResult> => {
    try {
      const idbKey = `${IDB_PREFIX}${cacheKey}`;
      const cached = await getOfflineValue<EnglishHadithEntry>(IDB_STORE, idbKey);
      if (cached && cached.text) {
        memoryCache.set(cacheKey, cached);
        return { status: 'ok', entry: cached };
      }

      const res = await fetch(`${API_BASE}/${cfg.edition}/${hadithNumber}.json`, {
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined,
      });
      if (res.status === 404) {
        memoryCache.set(cacheKey, null);
        return { status: 'missing' };
      }
      if (!res.ok) {
        return { status: 'error' };
      }
      const data = (await res.json()) as {
        hadiths?: Array<{
          text?: string;
          grades?: EnglishHadithGrade[];
          reference?: { book?: number; hadith?: number };
        }>;
      };
      const first = data?.hadiths?.[0];
      const text = (first?.text || '').trim();
      if (!text) {
        memoryCache.set(cacheKey, null);
        return { status: 'missing' };
      }
      const entry: EnglishHadithEntry = {
        text,
        grades: Array.isArray(first?.grades) ? first.grades : [],
        reference: first?.reference,
        sourceLabel: cfg.sourceLabel,
        translator: cfg.translator,
      };
      memoryCache.set(cacheKey, entry);
      void setOfflineValue(IDB_STORE, idbKey, entry);
      return { status: 'ok', entry };
    } catch {
      return { status: 'error' };
    } finally {
      inflightResultMap.delete(cacheKey);
    }
  })();

  inflightResultMap.set(cacheKey, task);
  return task;
}

export async function fetchEnglishHadith(
  bookSlug: string,
  hadithNumber: number
): Promise<EnglishHadithEntry | null> {
  const result = await fetchEnglishHadithResult(bookSlug, hadithNumber);
  return result.status === 'ok' ? result.entry : null;
}

/**
 * Quietly warms the memory + IndexedDB cache for visible Hadith records
 * so switching BN -> EN renders immediately.
 */
export async function prefetchEnglishHadiths(
  records: Array<{ bookSlug: string; number: number }>,
  concurrency = 4
): Promise<void> {
  const queue = records.filter((rec) => {
    if (!hasEnglishHadithEdition(rec.bookSlug)) return false;
    const key = `${rec.bookSlug}:${rec.number}`;
    return !memoryCache.has(key) && !inflightResultMap.has(key);
  });
  if (queue.length === 0) return;
  for (let i = 0; i < queue.length; i += concurrency) {
    const chunk = queue.slice(i, i + concurrency);
    await Promise.allSettled(chunk.map((item) => fetchEnglishHadithResult(item.bookSlug, item.number)));
  }
}

export function getCachedEnglishHadith(
  bookSlug: string,
  hadithNumber: number
): EnglishHadithEntry | null | undefined {
  return memoryCache.get(`${bookSlug}:${hadithNumber}`);
}

