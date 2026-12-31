import { apiUrl } from './apiBase';
import {
  deleteOfflineKeysByPrefix,
  getOfflineValue,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from './offlineStore';

export type WbwLang = 'bn' | 'en' | 'de' | 'hi' | 'id' | 'ru' | 'ta' | 'tr' | 'ur';

export const WBW_LANGUAGE_NAMES: Record<WbwLang, { bn: string; en: string }> = {
  bn: { bn: 'বাংলা', en: 'Bengali' },
  en: { bn: 'ইংরেজি', en: 'English' },
  de: { bn: 'জার্মান', en: 'German' },
  hi: { bn: 'হিন্দি', en: 'Hindi' },
  id: { bn: 'ইন্দোনেশীয়', en: 'Indonesian' },
  ru: { bn: 'রুশ', en: 'Russian' },
  ta: { bn: 'তামিল', en: 'Tamil' },
  tr: { bn: 'তুর্কি', en: 'Turkish' },
  ur: { bn: 'উর্দু', en: 'Urdu' },
};

export interface WbwWord {
  position: number;
  arabic: string;
  transliteration: string;
  meaningBn: string;
  meaningEn: string;
  meaningLocalized?: string;
  localizedLang?: string;
  audioUrl: string | null;
  root?: string;
  lemma?: string;
  pos?: string;
}

export interface WbwSurahData {
  surah: number;
  lang?: WbwLang;
  verses: Record<number, WbwWord[]>;
}

interface RawQcWord {
  position: number;
  char_type_name?: string;
  text_uthmani?: string;
  text?: string;
  audio_url?: string | null;
  translation?: { text?: string | null };
  transliteration?: { text?: string | null };
}

interface RawQcVerse {
  verse_number: number;
  words?: RawQcWord[];
}

interface RawQcResponse {
  verses?: RawQcVerse[];
  pagination?: { total_pages?: number };
}

const memoryCache = new Map<string, WbwSurahData>();
const inFlight = new Map<string, Promise<WbwSurahData>>();

async function fetchChapterWbwDirect(surah: number, lang: string): Promise<RawQcVerse[]> {
  const firstUrl = `https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=true&language=${lang}&word_fields=text_uthmani,audio_url,translation,transliteration&per_page=50&page=1`;
  const firstRes = await fetch(firstUrl, { headers: { Accept: 'application/json' } });
  if (!firstRes.ok) {
    throw new Error(`Quran word API returned ${firstRes.status}`);
  }
  const firstJson = (await firstRes.json()) as RawQcResponse;
  const allVerses: RawQcVerse[] = [...(firstJson.verses ?? [])];
  const totalPages = Math.min(8, Math.max(1, firstJson.pagination?.total_pages ?? 1));

  if (totalPages > 1) {
    const restPromises: Array<Promise<RawQcResponse>> = [];
    for (let page = 2; page <= totalPages; page++) {
      const url = `https://api.quran.com/api/v4/verses/by_chapter/${surah}?words=true&language=${lang}&word_fields=text_uthmani,audio_url,translation,transliteration&per_page=50&page=${page}`;
      restPromises.push(
        fetch(url, { headers: { Accept: 'application/json' } }).then((r) => {
          if (!r.ok) throw new Error(`Quran word API page ${page} returned ${r.status}`);
          return r.json() as Promise<RawQcResponse>;
        })
      );
    }
    const rest = await Promise.all(restPromises);
    for (const chunk of rest) {
      allVerses.push(...(chunk.verses ?? []));
    }
  }
  return allVerses;
}

function buildVerseTextMap(rawVerses: RawQcVerse[]): Map<number, Map<number, string>> {
  const byVerse = new Map<number, Map<number, string>>();
  for (const v of rawVerses) {
    const wm = new Map<number, string>();
    for (const w of v.words ?? []) {
      if (w.char_type_name !== 'end' && w.translation?.text) {
        wm.set(w.position, w.translation.text.trim());
      }
    }
    byVerse.set(v.verse_number, wm);
  }
  return byVerse;
}

/**
 * Direct client-side fallback for standalone Android APKs & static deployments
 * when the Express /api/quran/wbw endpoint is unavailable.
 */
async function fetchSurahWbwFromQuranCom(
  surahNumber: number,
  extraLang: WbwLang | null
): Promise<WbwSurahData> {
  const [bnVerses, enVerses, extraVerses] = await Promise.all([
    fetchChapterWbwDirect(surahNumber, 'bn'),
    fetchChapterWbwDirect(surahNumber, 'en'),
    extraLang ? fetchChapterWbwDirect(surahNumber, extraLang).catch(() => []) : Promise.resolve([]),
  ]);

  const enByVerse = buildVerseTextMap(enVerses);
  const extraByVerse = extraLang ? buildVerseTextMap(extraVerses) : null;

  const verses: Record<number, WbwWord[]> = {};
  for (const v of bnVerses) {
    const enMap = enByVerse.get(v.verse_number);
    const extraMap = extraByVerse?.get(v.verse_number);
    const list: WbwWord[] = [];
    let wordIdx = 0;
    for (const w of v.words ?? []) {
      if (w.char_type_name === 'end') continue;
      wordIdx += 1;
      const audioPath = w.audio_url?.trim();
      const localizedText = extraLang ? extraMap?.get(w.position) ?? '' : '';
      list.push({
        position: wordIdx,
        arabic: (w.text_uthmani || w.text || '').trim(),
        transliteration: (w.transliteration?.text || '').trim(),
        meaningBn: (w.translation?.text || '').trim(),
        meaningEn: enMap?.get(w.position) ?? '',
        ...(extraLang && localizedText
          ? { meaningLocalized: localizedText, localizedLang: extraLang }
          : extraLang
          ? { localizedLang: extraLang }
          : {}),
        audioUrl: audioPath ? `https://audio.qurancdn.com/${audioPath}` : null,
      });
    }
    verses[v.verse_number] = list;
  }

  return { surah: surahNumber, ...(extraLang ? { lang: extraLang } : {}), verses };
}

export async function fetchSurahWbw(
  surahNumber: number,
  lang: WbwLang = 'bn'
): Promise<WbwSurahData> {
  const extraLang: WbwLang | null = lang !== 'bn' && lang !== 'en' ? lang : null;
  const cacheKey = extraLang ? `${surahNumber}:${extraLang}` : `${surahNumber}`;
  const storageKey = extraLang ? `wbw:${surahNumber}:${extraLang}` : `wbw:${surahNumber}`;

  const cached = memoryCache.get(cacheKey);
  if (cached) return cached;

  const existing = inFlight.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const idbHit = await getOfflineValue<WbwSurahData>('quran_surahs', storageKey);
      if (idbHit && Object.keys(idbHit.verses || {}).length > 0) {
        memoryCache.set(cacheKey, idbHit);
        return idbHit;
      }

      // 1) Try backend API first (includes morphology root/lemma/pos + server cache)
      try {
        const query = extraLang ? `?lang=${encodeURIComponent(extraLang)}` : '';
        const res = await fetch(apiUrl(`/api/quran/wbw/${surahNumber}${query}`));
        if (res.ok) {
          const contentType = res.headers.get('content-type') ?? '';
          if (contentType.includes('application/json')) {
            const data = (await res.json()) as WbwSurahData;
            memoryCache.set(cacheKey, data);
            void setOfflineValue('quran_surahs', storageKey, data);
            return data;
          }
        }
      } catch {
        // Backend unavailable (standalone APK / static host) — fall back directly
      }

      // 2) Direct fallback to Quran.com API
      const fallbackData = await fetchSurahWbwFromQuranCom(surahNumber, extraLang);
      memoryCache.set(cacheKey, fallbackData);
      void setOfflineValue('quran_surahs', storageKey, fallbackData);
      return fallbackData;
    } finally {
      inFlight.delete(cacheKey);
    }
  })();

  inFlight.set(cacheKey, promise);
  return promise;
}

export async function getWbwOfflineStats(): Promise<{
  downloadedSurahs: number;
  totalSurahs: number;
  isComplete: boolean;
}> {
  const keys = await listOfflineKeys('quran_surahs');
  const uniqueSurahs = new Set<string>();
  for (const k of keys) {
    if (!k.startsWith('wbw:')) continue;
    const surahPart = k.split(':')[1];
    if (surahPart) uniqueSurahs.add(surahPart);
  }
  const count = uniqueSurahs.size;
  return { downloadedSurahs: count, totalSurahs: 114, isComplete: count >= 114 };
}

export async function downloadAllWbwOffline(
  onProgress?: (p: { done: number; total: number }) => void,
  signal?: AbortSignal,
  lang: WbwLang = 'bn'
): Promise<number> {
  void requestPersistentStorage();
  const extraLang: WbwLang | null = lang !== 'bn' && lang !== 'en' ? lang : null;
  const keys = new Set(
    (await listOfflineKeys('quran_surahs')).filter((k) => k.startsWith('wbw:'))
  );
  let done = 0;
  const todo: number[] = [];
  for (let s = 1; s <= 114; s++) {
    const key = extraLang ? `wbw:${s}:${extraLang}` : `wbw:${s}`;
    if (keys.has(key)) done += 1;
    else todo.push(s);
  }
  onProgress?.({ done, total: 114 });
  const BATCH = 4;
  for (let i = 0; i < todo.length; i += BATCH) {
    if (signal?.aborted) break;
    const chunk = todo.slice(i, i + BATCH);
    await Promise.all(
      chunk.map(async (s) => {
        try {
          await fetchSurahWbw(s, lang);
        } catch {
          // continue
        } finally {
          done += 1;
          onProgress?.({ done, total: 114 });
        }
      })
    );
  }
  return done;
}

export async function clearWbwOffline(): Promise<void> {
  await deleteOfflineKeysByPrefix('quran_surahs', 'wbw:');
  memoryCache.clear();
}

