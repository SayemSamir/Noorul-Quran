export type TafsirLang = 'bn' | 'en';

export interface TafsirSourceMeta {
  id: string;
  lang: TafsirLang;
  name: string;
  shortName: string;
  author: string;
  provider: string;
  sourceType: 'offline-tafhim' | 'quran-com' | 'spa5k';
  quranComId?: number;
  spa5kSlug?: string;
}

export interface TafsirEntryResult {
  sourceId: string;
  lang: TafsirLang;
  surahNumber: number;
  ayahNumber: number;
  verseRangeLabel: string;
  html: string;
  plainText: string;
  bookName: string;
  author: string;
  provider: string;
  status: 'ok' | 'unavailable';
}

/**
 * Verified authentic Tafsir sources.
 * Bengali default uses the bundled offline Tafhimul Quran dataset.
 * English sources provide genuine English scholarly commentary (never translated from Bengali).
 */
export const VERIFIED_TAFSIR_SOURCES: TafsirSourceMeta[] = [
  // Bengali sources
  {
    id: 'bn-tafhim',
    lang: 'bn',
    name: 'তাফহীমুল কুরআন (অফলাইন)',
    shortName: 'তাফহীমুল কুরআন',
    author: "সাইয়েদ আবুল আ'লা মওদুদী",
    provider: 'অফলাইন ডাটাবেস (Tafhimul Quran)',
    sourceType: 'offline-tafhim',
  },
  {
    id: 'bn-ibn-kathir',
    lang: 'bn',
    name: 'তাফসীর ইবনে কাসীর (বাংলা)',
    shortName: 'ইবনে কাসীর',
    author: 'হাফিজ ইবনে কাসীর · তাওহীদ পাবলিকেশন',
    provider: 'Quran.com API',
    sourceType: 'quran-com',
    quranComId: 164,
  },
  {
    id: 'bn-fathul-majid',
    lang: 'bn',
    name: 'তাফসীর ফাতহুল মাজীদ (বাংলা)',
    shortName: 'ফাতহুল মাজীদ',
    author: 'আবদুর রহমান বিন হাসান আলে-শাইখ',
    provider: 'Quran.com API',
    sourceType: 'quran-com',
    quranComId: 381,
  },
  {
    id: 'bn-abu-bakr-zakaria',
    lang: 'bn',
    name: 'তাফসীর আবু বকর যাকারিয়া',
    shortName: 'আবু বকর যাকারিয়া',
    author: 'ড. আবু বকর মুহাম্মাদ যাকারিয়া',
    provider: 'Quran.com API',
    sourceType: 'quran-com',
    quranComId: 166,
  },
  {
    id: 'bn-ahsanul-bayaan',
    lang: 'bn',
    name: 'তাফসীর আহসানুল বায়ান',
    shortName: 'আহসানুল বায়ান',
    author: 'বায়ান ফাউন্ডেশন',
    provider: 'Quran.com API',
    sourceType: 'quran-com',
    quranComId: 165,
  },

  // English sources (genuine scholarly English commentaries)
  {
    id: 'en-ibn-kathir',
    lang: 'en',
    name: 'Tafsir Ibn Kathir (Abridged)',
    shortName: 'Ibn Kathir',
    author: 'Hafiz Ibn Kathir',
    provider: 'Quran.com API',
    sourceType: 'quran-com',
    quranComId: 169,
  },
  {
    id: 'en-maarif-ul-quran',
    lang: 'en',
    name: "Ma'arif al-Qur'an",
    shortName: "Ma'arif al-Qur'an",
    author: 'Mufti Muhammad Shafi',
    provider: 'Quran.com API',
    sourceType: 'quran-com',
    quranComId: 168,
  },
  {
    id: 'en-tazkirul-quran',
    lang: 'en',
    name: 'Tazkirul Quran',
    shortName: 'Tazkirul Quran',
    author: 'Maulana Wahiduddin Khan',
    provider: 'Quran.com API',
    sourceType: 'quran-com',
    quranComId: 817,
  },
  {
    id: 'en-al-jalalayn',
    lang: 'en',
    name: 'Tafsir al-Jalalayn',
    shortName: 'Al-Jalalayn',
    author: 'Jalal al-Din al-Mahalli & al-Suyuti',
    provider: 'Tafsir API (jsDelivr)',
    sourceType: 'spa5k',
    spa5kSlug: 'en-al-jalalayn',
  },
];

export const BN_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'bn');
export const EN_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'en');

const STORAGE_BN_SOURCE = 'noorul_tafsir_bn_source_v1';
const STORAGE_EN_SOURCE = 'noorul_tafsir_en_source_v1';
const STORAGE_CACHE_PREFIX = 'noorul_tafsir_entry_v1:';
const MAX_LOCAL_CACHE_ENTRIES = 60;

export function getTafsirSourceMeta(sourceId: string): TafsirSourceMeta | undefined {
  return VERIFIED_TAFSIR_SOURCES.find((s) => s.id === sourceId);
}

export function loadSelectedTafsirSourceId(lang: TafsirLang): string {
  const fallback = lang === 'bn' ? 'bn-tafhim' : 'en-ibn-kathir';
  try {
    const raw = localStorage.getItem(lang === 'bn' ? STORAGE_BN_SOURCE : STORAGE_EN_SOURCE);
    if (!raw) return fallback;
    const found = VERIFIED_TAFSIR_SOURCES.find((s) => s.id === raw && s.lang === lang);
    return found ? found.id : fallback;
  } catch {
    return fallback;
  }
}

export function saveSelectedTafsirSourceId(lang: TafsirLang, sourceId: string): void {
  try {
    localStorage.setItem(lang === 'bn' ? STORAGE_BN_SOURCE : STORAGE_EN_SOURCE, sourceId);
  } catch {
    // ignore quota errors
  }
}

const memoryCache = new Map<string, TafsirEntryResult>();
const inflightRequests = new Map<string, Promise<TafsirEntryResult>>();

function cacheKey(sourceId: string, surahNumber: number, ayahNumber: number): string {
  return `${sourceId}:${surahNumber}:${ayahNumber}`;
}

function readLocalEntry(key: string): TafsirEntryResult | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TafsirEntryResult;
    if (!parsed || typeof parsed.html !== 'string' || typeof parsed.plainText !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalEntry(key: string, entry: TafsirEntryResult): void {
  // Avoid caching massive entries that would quickly exhaust localStorage quota
  if (entry.plainText.length > 28000 || entry.status !== 'ok') return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORAGE_CACHE_PREFIX)) keys.push(k);
    }
    if (keys.length >= MAX_LOCAL_CACHE_ENTRIES) {
      keys.slice(0, Math.max(1, keys.length - MAX_LOCAL_CACHE_ENTRIES + 1)).forEach((k) => {
        localStorage.removeItem(k);
      });
    }
    localStorage.setItem(`${STORAGE_CACHE_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // ignore quota errors
  }
}

export function stripHtmlToPlainText(raw: string): string {
  const withBreaks = String(raw || '')
    .replace(/<\/?(h[1-6]|p|div|li|blockquote)[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
  return withBreaks
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function plainTextToSafeParagraphHtml(text: string): string {
  const normalized = String(text || '').trim();
  if (!normalized) return '';
  // If already contains HTML tags, return as-is for safe DOMParser block rendering
  if (/<(p|h[1-6]|div|br|li|blockquote)\b/i.test(normalized)) {
    return normalized;
  }
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paragraphs.map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`).join('');
}

function formatVerseRangeLabel(
  versesObj: Record<string, unknown> | undefined,
  surahNumber: number,
  ayahNumber: number
): string {
  const fallback = `${surahNumber}:${ayahNumber}`;
  if (!versesObj || typeof versesObj !== 'object') return fallback;
  const keys = Object.keys(versesObj)
    .filter((k) => /^\d+:\d+$/.test(k))
    .sort((a, b) => {
      const [sa, aa] = a.split(':').map(Number);
      const [sb, ab] = b.split(':').map(Number);
      return sa === sb ? aa - ab : sa - sb;
    });
  if (keys.length === 0) return fallback;
  if (keys.length === 1) return keys[0];
  const first = keys[0];
  const last = keys[keys.length - 1];
  const [sf] = first.split(':');
  const [sl, al] = last.split(':');
  return sf === sl ? `${first}–${al}` : `${first}–${last}`;
}

export async function fetchAyahTafsir(
  sourceId: string,
  surahNumber: number,
  ayahNumber: number
): Promise<TafsirEntryResult> {
  const meta = getTafsirSourceMeta(sourceId);
  if (!meta) {
    throw new Error(`Unknown tafsir source: ${sourceId}`);
  }
  if (meta.sourceType === 'offline-tafhim') {
    throw new Error('Offline Tafhimul Quran should be loaded from the bundled dataset.');
  }

  const key = cacheKey(sourceId, surahNumber, ayahNumber);
  const memHit = memoryCache.get(key);
  if (memHit) return memHit;

  const localHit = readLocalEntry(key);
  if (localHit) {
    memoryCache.set(key, localHit);
    return localHit;
  }

  const existing = inflightRequests.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<TafsirEntryResult> => {
    let rawText = '';
    let verseRangeLabel = `${surahNumber}:${ayahNumber}`;

    if (meta.sourceType === 'quran-com' && meta.quranComId) {
      const url = `https://api.quran.com/api/v4/tafsirs/${meta.quranComId}/by_ayah/${surahNumber}:${ayahNumber}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (res.status === 404) {
        return {
          sourceId: meta.id,
          lang: meta.lang,
          surahNumber,
          ayahNumber,
          verseRangeLabel,
          html: '',
          plainText: '',
          bookName: meta.name,
          author: meta.author,
          provider: meta.provider,
          status: 'unavailable',
        };
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as {
        tafsir?: {
          text?: string;
          verses?: Record<string, unknown>;
        };
      };
      rawText = String(json.tafsir?.text ?? '').trim();
      verseRangeLabel = formatVerseRangeLabel(json.tafsir?.verses, surahNumber, ayahNumber);
    } else if (meta.sourceType === 'spa5k' && meta.spa5kSlug) {
      const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${meta.spa5kSlug}/${surahNumber}/${ayahNumber}.json`;
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (res.status === 404) {
        return {
          sourceId: meta.id,
          lang: meta.lang,
          surahNumber,
          ayahNumber,
          verseRangeLabel,
          html: '',
          plainText: '',
          bookName: meta.name,
          author: meta.author,
          provider: meta.provider,
          status: 'unavailable',
        };
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as { text?: string };
      rawText = String(json.text ?? '').trim();
    }

    const html = plainTextToSafeParagraphHtml(rawText);
    const plainText = stripHtmlToPlainText(rawText);

    const entry: TafsirEntryResult = {
      sourceId: meta.id,
      lang: meta.lang,
      surahNumber,
      ayahNumber,
      verseRangeLabel,
      html,
      plainText,
      bookName: meta.name,
      author: meta.author,
      provider: meta.provider,
      status: plainText.length > 0 ? 'ok' : 'unavailable',
    };

    if (entry.status === 'ok') {
      memoryCache.set(key, entry);
      writeLocalEntry(key, entry);
    }
    return entry;
  })().finally(() => {
    inflightRequests.delete(key);
  });

  inflightRequests.set(key, promise);
  return promise;
}
