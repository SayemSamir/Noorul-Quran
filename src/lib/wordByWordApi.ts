import { apiUrl } from './apiBase';

export interface WbwWord {
  position: number;
  arabic: string;
  transliteration: string;
  meaningBn: string;
  meaningEn: string;
  audioUrl: string | null;
  root?: string;
  lemma?: string;
  pos?: string;
}

export interface WbwSurahData {
  surah: number;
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

const memoryCache = new Map<number, WbwSurahData>();
const inFlight = new Map<number, Promise<WbwSurahData>>();

async function fetchChapterWbwDirect(surah: number, lang: 'bn' | 'en'): Promise<RawQcVerse[]> {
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

/**
 * Direct client-side fallback for standalone Android APKs & static deployments
 * when the Express /api/quran/wbw endpoint is unavailable.
 */
async function fetchSurahWbwFromQuranCom(surahNumber: number): Promise<WbwSurahData> {
  const [bnVerses, enVerses] = await Promise.all([
    fetchChapterWbwDirect(surahNumber, 'bn'),
    fetchChapterWbwDirect(surahNumber, 'en'),
  ]);

  const enByVerse = new Map<number, Map<number, string>>();
  for (const v of enVerses) {
    const wm = new Map<number, string>();
    for (const w of v.words ?? []) {
      if (w.char_type_name !== 'end' && w.translation?.text) {
        wm.set(w.position, w.translation.text.trim());
      }
    }
    enByVerse.set(v.verse_number, wm);
  }

  const verses: Record<number, WbwWord[]> = {};
  for (const v of bnVerses) {
    const enMap = enByVerse.get(v.verse_number);
    const list: WbwWord[] = [];
    let wordIdx = 0;
    for (const w of v.words ?? []) {
      if (w.char_type_name === 'end') continue;
      wordIdx += 1;
      const audioPath = w.audio_url?.trim();
      list.push({
        position: wordIdx,
        arabic: (w.text_uthmani || w.text || '').trim(),
        transliteration: (w.transliteration?.text || '').trim(),
        meaningBn: (w.translation?.text || '').trim(),
        meaningEn: enMap?.get(w.position) ?? '',
        audioUrl: audioPath ? `https://audio.qurancdn.com/${audioPath}` : null,
      });
    }
    verses[v.verse_number] = list;
  }

  return { surah: surahNumber, verses };
}

export async function fetchSurahWbw(surahNumber: number): Promise<WbwSurahData> {
  const cached = memoryCache.get(surahNumber);
  if (cached) return cached;

  const existing = inFlight.get(surahNumber);
  if (existing) return existing;

  const promise = (async () => {
    try {
      // 1) Try backend API first (includes morphology root/lemma/pos + server cache)
      try {
        const res = await fetch(apiUrl(`/api/quran/wbw/${surahNumber}`));
        if (res.ok) {
          const contentType = res.headers.get('content-type') ?? '';
          if (contentType.includes('application/json')) {
            const data = (await res.json()) as WbwSurahData;
            memoryCache.set(surahNumber, data);
            return data;
          }
        }
      } catch {
        // Backend unavailable (standalone APK / static host) — fall back directly
      }

      // 2) Direct fallback to Quran.com API
      const fallbackData = await fetchSurahWbwFromQuranCom(surahNumber);
      memoryCache.set(surahNumber, fallbackData);
      return fallbackData;
    } finally {
      inFlight.delete(surahNumber);
    }
  })();

  inFlight.set(surahNumber, promise);
  return promise;
}
