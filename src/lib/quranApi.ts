import type {
  AyahAudioTimingEntry,
  AyahItem,
  HadithBook,
  HadithEntry,
  Reciter,
  SurahSummary,
  TafsirOption,
  VerseTimingSegment,
} from '../types';
import {
  deleteOfflineKeysByPrefix,
  getOfflineValue,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from './offlineStore';
import {
  getVerifiedAyahRecitationId,
  normalizeQuranComAudioUrl,
  parseAyahWordSegments,
  parseChapterWordSegments,
} from './wordTimingSync';

export const TAFSIR_OPTIONS: TafsirOption[] = [
  {
    slug: 'bn-tafisr-fathul-majid',
    labelEn: 'Tafsir Fathul Majid (Bangla)',
    labelBn: 'তাফসীর ফাতহুল মাজীদ (বাংলা)',
    language: 'bn',
  },
  {
    slug: 'bn-tafsir-abu-bakr-zakaria',
    labelEn: 'Tafsir Abu Bakr Zakaria (Bangla)',
    labelBn: 'তাফসীর আবু বকর যাকারিয়া (বাংলা)',
    language: 'bn',
  },
  {
    slug: 'en-tafisr-ibn-kathir',
    labelEn: 'Tafsir Ibn Kathir (English)',
    labelBn: 'তাফসীর ইবনে কাসীর (ইংরেজি)',
    language: 'en',
  },
  {
    slug: 'en-al-jalalayn',
    labelEn: 'Tafsir al-Jalalayn (English)',
    labelBn: 'তাফসীর আল-জালালাইন (ইংরেজি)',
    language: 'en',
  },
  {
    slug: 'ar-tafsir-muyassar',
    labelEn: 'Tafsir al-Muyassar (Arabic)',
    labelBn: 'তাফসীর আল-মুয়াসসার (আরবি)',
    language: 'ar',
  },
];

export const HADITH_BOOKS: HadithBook[] = [
  {
    id: 'bukhari',
    nameEn: 'Sahih al-Bukhari',
    nameBn: 'সহীহ বুখারী',
    editionBn: 'ben-bukhari',
    editionEn: 'eng-bukhari',
    editionAr: 'ara-bukhari',
    maxSections: 97,
  },
  {
    id: 'muslim',
    nameEn: 'Sahih Muslim',
    nameBn: 'সহীহ মুসলিম',
    editionBn: 'ben-muslim',
    editionEn: 'eng-muslim',
    editionAr: 'ara-muslim',
    maxSections: 56,
  },
  {
    id: 'abudawud',
    nameEn: 'Sunan Abi Dawud',
    nameBn: 'সুনান আবু দাউদ',
    editionBn: 'ben-abudawud',
    editionEn: 'eng-abudawud',
    editionAr: 'ara-abudawud',
    maxSections: 43,
  },
  {
    id: 'tirmidhi',
    nameEn: 'Jami` at-Tirmidhi',
    nameBn: 'জামে আত-তিরমিযী',
    editionBn: 'ben-tirmidhi',
    editionEn: 'eng-tirmidhi',
    editionAr: 'ara-tirmidhi',
    maxSections: 49,
  },
  {
    id: 'nasai',
    nameEn: "Sunan an-Nasa'i",
    nameBn: 'সুনান আন-নাসায়ী',
    editionBn: 'ben-nasai',
    editionEn: 'eng-nasai',
    editionAr: 'ara-nasai',
    maxSections: 51,
  },
  {
    id: 'ibnmajah',
    nameEn: 'Sunan Ibn Majah',
    nameBn: 'সুনান ইবনে মাজাহ',
    editionBn: 'ben-ibnmajah',
    editionEn: 'eng-ibnmajah',
    editionAr: 'ara-ibnmajah',
    maxSections: 37,
  },
];

const surahCache = new Map<number, AyahItem[]>();
const tafsirCache = new Map<string, Record<number, string>>();
const surahAudioCache = new Map<string, string>();
const surahAudioTimingsCache = new Map<string, ChapterAudioPayload>();
const ayahTimingsCache = new Map<string, Record<number, AyahAudioTimingEntry>>();
const ayahTimingsInFlight = new Map<string, Promise<Record<number, AyahAudioTimingEntry> | null>>();
const STORAGE_AUDIO_DURATIONS = 'noorul_audio_durations_v1';
let surahDurationMemCache: Record<string, number> | null = null;
let surahListCache: SurahSummary[] | null = null;

function readDurationCache(): Record<string, number> {
  if (surahDurationMemCache) return surahDurationMemCache;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_AUDIO_DURATIONS) : null;
    surahDurationMemCache = raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    surahDurationMemCache = {};
  }
  return surahDurationMemCache;
}

export function getCachedSurahDuration(reciterId: string, surahNumber: number): number | undefined {
  const val = readDurationCache()[`${reciterId}:${surahNumber}`];
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : undefined;
}

export function setCachedSurahDuration(reciterId: string, surahNumber: number, durationSec: number): void {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return;
  const cache = readDurationCache();
  const key = `${reciterId}:${surahNumber}`;
  if (cache[key] && Math.abs(cache[key] - durationSec) < 1) return;
  cache[key] = Math.round(durationSec);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_AUDIO_DURATIONS, JSON.stringify(cache));
    }
  } catch {
    // ignore quota errors
  }
}

export interface QuranOfflineStats {
  downloadedSurahs: number;
  totalSurahs: number;
  hasSurahList: boolean;
  isComplete: boolean;
}

export async function getQuranOfflineStats(): Promise<QuranOfflineStats> {
  const keys = await listOfflineKeys('quran_surahs');
  const surahKeys = keys.filter((k) => k.startsWith('surah:'));
  return {
    downloadedSurahs: surahKeys.length,
    totalSurahs: 114,
    hasSurahList: keys.includes('__surah_list__'),
    isComplete: surahKeys.length >= 114,
  };
}

export async function downloadAllQuranSurahs(
  onProgress?: (p: { done: number; total: number; skipped: number }) => void,
  signal?: AbortSignal
): Promise<QuranOfflineStats> {
  void requestPersistentStorage();
  await fetchSurahList().catch(() => []);
  const keys = new Set(
    (await listOfflineKeys('quran_surahs')).filter((k) => k.startsWith('surah:'))
  );
  let done = 0;
  let skipped = 0;
  const todo: number[] = [];
  for (let s = 1; s <= 114; s++) {
    if (keys.has(`surah:${s}`)) {
      done += 1;
      skipped += 1;
    } else {
      todo.push(s);
    }
  }
  onProgress?.({ done, total: 114, skipped });
  const BATCH = 6;
  for (let i = 0; i < todo.length; i += BATCH) {
    if (signal?.aborted) break;
    const batch = todo.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async (n) => {
        try {
          await fetchSurahAyahs(n);
        } catch {
          // keep going for remaining surahs
        } finally {
          done += 1;
          onProgress?.({ done, total: 114, skipped });
        }
      })
    );
  }
  return getQuranOfflineStats();
}

export async function clearQuranOfflineCache(): Promise<void> {
  await deleteOfflineKeysByPrefix('quran_surahs', 'surah:');
  surahCache.clear();
}

export async function fetchSurahList(): Promise<SurahSummary[]> {
  if (surahListCache) return surahListCache;
  const offlineList = await getOfflineValue<SurahSummary[]>('quran_surahs', '__surah_list__');
  if (offlineList && offlineList.length === 114) {
    surahListCache = offlineList;
    return offlineList;
  }
  try {
    const res = await fetch('https://api.alquran.cloud/v1/surah');
    if (!res.ok) throw new Error('Failed to load Surah directory');
    const json = (await res.json()) as { data: SurahSummary[] };
    surahListCache = json.data;
    void setOfflineValue('quran_surahs', '__surah_list__', json.data);
    return json.data;
  } catch (err) {
    if (offlineList && offlineList.length > 0) {
      surahListCache = offlineList;
      return offlineList;
    }
    throw err;
  }
}

export async function fetchSurahAyahs(surahNumber: number): Promise<AyahItem[]> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;

  const offlineHit = await getOfflineValue<AyahItem[]>('quran_surahs', `surah:${surahNumber}`);
  if (offlineHit && offlineHit.length > 0) {
    surahCache.set(surahNumber, offlineHit);
    return offlineHit;
  }

  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,bn.bengali,en.sahih,en.transliteration`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load Surah ${surahNumber}`);
  const json = (await res.json()) as {
    data: Array<{
      ayahs: Array<{
        number: number;
        numberInSurah: number;
        text: string;
        juz: number;
        page: number;
      }>;
    }>;
  };

  const [ar, bn, en, tr] = json.data;
  const merged: AyahItem[] = ar.ayahs.map((ayah, idx) => ({
    number: ayah.number,
    numberInSurah: ayah.numberInSurah,
    arabic: ayah.text,
    bangla: bn?.ayahs[idx]?.text ?? '',
    english: en?.ayahs[idx]?.text ?? '',
    transliteration: tr?.ayahs[idx]?.text ?? '',
    juz: ayah.juz,
    page: ayah.page,
  }));

  surahCache.set(surahNumber, merged);
  void setOfflineValue('quran_surahs', `surah:${surahNumber}`, merged);
  return merged;
}

export function getAyahAudioUrl(reciter: Reciter, globalAyahNumber: number): string {
  const edition = reciter.edition || 'ar.alafasy';
  const bitrate = reciter.ayahBitrate || 128;
  return `https://cdn.islamic.network/quran/audio/${bitrate}/${edition}/${globalAyahNumber}.mp3`;
}

export interface ChapterAudioPayload {
  url: string;
  durationMs?: number;
  timestamps: VerseTimingSegment[];
}

export async function fetchChapterAudioWithTimings(
  reciter: Reciter,
  surahNumber: number
): Promise<ChapterAudioPayload> {
  const key = `${reciter.id}:${surahNumber}`;
  const cached = surahAudioTimingsCache.get(key);
  if (cached) return cached;

  if (reciter.source === 'mp3quran' && reciter.mp3quranServer) {
    const base = reciter.mp3quranServer.endsWith('/')
      ? reciter.mp3quranServer
      : `${reciter.mp3quranServer}/`;
    const padded = String(surahNumber).padStart(3, '0');
    const payload: ChapterAudioPayload = { url: `${base}${padded}.mp3`, timestamps: [] };
    surahAudioCache.set(key, payload.url);
    surahAudioTimingsCache.set(key, payload);
    return payload;
  }

  const idbKey = `audio_chapter_timings_v1:${reciter.id}:${surahNumber}`;
  if (reciter.source === 'qurancom' && reciter.quranComId) {
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/chapter_recitations/${reciter.quranComId}/${surahNumber}?segments=true`
      );
      if (res.ok) {
        const json = (await res.json()) as {
          audio_file?: {
            audio_url?: string;
            duration?: number;
            timestamps?: Array<{
              verse_key?: string;
              timestamp_from?: number;
              timestamp_to?: number;
              duration?: number;
              segments?: unknown;
            }>;
          };
        };
        const af = json.audio_file;
        if (af?.audio_url) {
          const timestamps: VerseTimingSegment[] = Array.isArray(af.timestamps)
            ? af.timestamps
                .map((t): VerseTimingSegment | null => {
                  const vk = String(t.verse_key ?? '');
                  const parts = vk.split(':');
                  const verseNumber = Number(parts[1]);
                  const timestampFrom = Number(t.timestamp_from);
                  const timestampTo = Number(t.timestamp_to);
                  if (
                    !Number.isFinite(verseNumber) ||
                    verseNumber <= 0 ||
                    !Number.isFinite(timestampFrom) ||
                    !Number.isFinite(timestampTo)
                  ) {
                    return null;
                  }
                  const wordSegments = parseChapterWordSegments(t.segments);
                  return {
                    verseKey: vk,
                    verseNumber,
                    timestampFrom,
                    timestampTo,
                    durationMs: Number.isFinite(Number(t.duration))
                      ? Number(t.duration)
                      : Math.max(0, timestampTo - timestampFrom),
                    wordSegments,
                    hasValidWordSync: wordSegments.length > 0,
                  };
                })
                .filter((x): x is VerseTimingSegment => x !== null)
                .sort((a, b) => a.timestampFrom - b.timestampFrom)
            : [];

          const durationMs =
            typeof af.duration === 'number' && Number.isFinite(af.duration) && af.duration > 0
              ? af.duration
              : undefined;
          if (durationMs) {
            setCachedSurahDuration(reciter.id, surahNumber, durationMs / 1000);
          }

          const payload: ChapterAudioPayload = {
            url: normalizeQuranComAudioUrl(af.audio_url),
            durationMs,
            timestamps,
          };
          surahAudioCache.set(key, payload.url);
          surahAudioTimingsCache.set(key, payload);
          if (timestamps.length > 0) {
            void setOfflineValue('quran_surahs', idbKey, payload);
          }
          return payload;
        }
      }
    } catch {
      // Check offline cache before falling back
      const idbHit = await getOfflineValue<ChapterAudioPayload>('quran_surahs', idbKey);
      if (idbHit && idbHit.timestamps.length > 0) {
        surahAudioCache.set(key, idbHit.url);
        surahAudioTimingsCache.set(key, idbHit);
        return idbHit;
      }
    }
  }

  const fallbackSlug = reciter.surahCdnSlug || reciter.edition || 'ar.alafasy';
  const fallbackUrl = `https://cdn.islamic.network/quran/audio-surah/128/${fallbackSlug}/${surahNumber}.mp3`;
  const payload: ChapterAudioPayload = { url: fallbackUrl, timestamps: [] };
  surahAudioCache.set(key, fallbackUrl);
  surahAudioTimingsCache.set(key, payload);
  return payload;
}

interface RawAyahAudioApiResponse {
  audio_files?: Array<{
    verse_key?: string;
    url?: string;
    segments?: unknown;
  }>;
  pagination?: {
    total_pages?: number;
  };
}

/**
 * Fetches verified Ayah-by-Ayah matched audio URLs + word-level segments for a whole Surah.
 * Returns null cleanly if this reciter does not have verified Quran.com ayah timestamps.
 */
export async function fetchAyahAudioTimingsForSurah(
  reciter: Reciter,
  surahNumber: number
): Promise<Record<number, AyahAudioTimingEntry> | null> {
  const rid = getVerifiedAyahRecitationId(reciter);
  if (!rid || surahNumber < 1 || surahNumber > 114) return null;

  const cacheKey = `${rid}:${surahNumber}`;
  const memHit = ayahTimingsCache.get(cacheKey);
  if (memHit) return memHit;

  const existingFlight = ayahTimingsInFlight.get(cacheKey);
  if (existingFlight) return existingFlight;

  const promise = (async (): Promise<Record<number, AyahAudioTimingEntry> | null> => {
    const idbKey = `audio_ayah_timings_v1:${rid}:${surahNumber}`;
    const idbHit = await getOfflineValue<Record<number, AyahAudioTimingEntry>>('quran_surahs', idbKey);
    if (idbHit && Object.keys(idbHit).length > 0) {
      ayahTimingsCache.set(cacheKey, idbHit);
      return idbHit;
    }

    try {
      const firstRes = await fetch(
        `https://api.quran.com/api/v4/recitations/${rid}/by_chapter/${surahNumber}?fields=segments&per_page=50&page=1`
      );
      if (!firstRes.ok) return null;
      const firstJson = (await firstRes.json()) as RawAyahAudioApiResponse;
      const totalPages = Math.min(8, Math.max(1, firstJson.pagination?.total_pages ?? 1));
      const allFiles = [...(firstJson.audio_files ?? [])];

      if (totalPages > 1) {
        const rest = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, i) =>
            fetch(
              `https://api.quran.com/api/v4/recitations/${rid}/by_chapter/${surahNumber}?fields=segments&per_page=50&page=${i + 2}`
            ).then((r) => (r.ok ? (r.json() as Promise<RawAyahAudioApiResponse>) : { audio_files: [] }))
          )
        );
        for (const chunk of rest) {
          allFiles.push(...(chunk.audio_files ?? []));
        }
      }

      const map: Record<number, AyahAudioTimingEntry> = {};
      for (const file of allFiles) {
        const vk = String(file.verse_key ?? '');
        const verseNum = Number(vk.split(':')[1]);
        const audioUrl = normalizeQuranComAudioUrl(file.url ?? '');
        if (!Number.isFinite(verseNum) || verseNum <= 0 || !audioUrl) continue;
        const wordSegments = parseAyahWordSegments(file.segments);
        map[verseNum] = {
          verseKey: vk,
          verseNumber: verseNum,
          audioUrl,
          wordSegments,
          hasValidWordSync: wordSegments.length > 0,
        };
      }

      if (Object.keys(map).length === 0) return null;
      ayahTimingsCache.set(cacheKey, map);
      void setOfflineValue('quran_surahs', idbKey, map);
      return map;
    } catch {
      return null;
    } finally {
      ayahTimingsInFlight.delete(cacheKey);
    }
  })();

  ayahTimingsInFlight.set(cacheKey, promise);
  return promise;
}

export async function resolveSurahAudioUrl(reciter: Reciter, surahNumber: number): Promise<string> {
  const key = `${reciter.id}:${surahNumber}`;
  const cached = surahAudioCache.get(key);
  if (cached) return cached;
  const payload = await fetchChapterAudioWithTimings(reciter, surahNumber);
  return payload.url;
}

export function getSurahFallbackAudioUrls(reciter: Reciter, surahNumber: number): string[] {
  const urls: string[] = [];
  if (reciter.surahCdnSlug) {
    urls.push(
      `https://cdn.islamic.network/quran/audio-surah/128/${reciter.surahCdnSlug}/${surahNumber}.mp3`
    );
  }
  if (reciter.edition && reciter.edition !== reciter.surahCdnSlug) {
    urls.push(
      `https://cdn.islamic.network/quran/audio-surah/128/${reciter.edition}/${surahNumber}.mp3`
    );
  }
  return Array.from(new Set(urls));
}

export async function fetchSurahTafsir(
  slug: string,
  surahNumber: number
): Promise<Record<number, string>> {
  const key = `${slug}:${surahNumber}`;
  const cached = tafsirCache.get(key);
  if (cached) return cached;

  const idbHit = await getOfflineValue<{ ayahs?: Record<number, string> }>(
    'tafsir_surahs',
    `slug:${key}`
  );
  if (idbHit?.ayahs && Object.keys(idbHit.ayahs).length > 0) {
    tafsirCache.set(key, idbHit.ayahs);
    return idbHit.ayahs;
  }

  const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${slug}/${surahNumber}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Tafsir unavailable (${slug} / Surah ${surahNumber})`);
  const json = (await res.json()) as
    | { ayahs?: Array<{ ayah?: number; text?: string }> }
    | Array<{ ayah?: number; text?: string }>;
  const list = Array.isArray(json) ? json : json.ayahs ?? [];
  const map: Record<number, string> = {};
  list.forEach((item, idx) => {
    const num = typeof item.ayah === 'number' && item.ayah > 0 ? item.ayah : idx + 1;
    if (typeof item.text === 'string') map[num] = item.text;
  });
  tafsirCache.set(key, map);
  void setOfflineValue('tafsir_surahs', `slug:${key}`, { ayahs: map, updatedAt: Date.now() });
  return map;
}

export async function fetchHadithSection(
  book: HadithBook,
  sectionNumber: number,
  lang: 'bn' | 'en' | 'ar'
): Promise<HadithEntry[]> {
  const primaryEdition =
    lang === 'bn' ? book.editionBn : lang === 'en' ? book.editionEn : book.editionAr;

  const primaryUrl = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${primaryEdition}/sections/${sectionNumber}.min.json`;
  const arabicUrl = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${book.editionAr}/sections/${sectionNumber}.min.json`;

  const [primaryRes, arabicRes] = await Promise.all([
    fetch(primaryUrl),
    lang !== 'ar' ? fetch(arabicUrl).catch(() => null) : Promise.resolve(null),
  ]);

  if (!primaryRes.ok) {
    throw new Error(`Could not load section ${sectionNumber} of ${book.nameEn}`);
  }

  const primaryJson = (await primaryRes.json()) as {
    hadiths?: Array<{
      hadithnumber: number;
      text: string;
      grades?: Array<{ name: string; grade: string }>;
    }>;
  };

  const arabicMap = new Map<number, string>();
  if (arabicRes && arabicRes.ok) {
    const arJson = (await arabicRes.json()) as {
      hadiths?: Array<{ hadithnumber: number; text: string }>;
    };
    for (const h of arJson.hadiths ?? []) {
      arabicMap.set(h.hadithnumber, h.text);
    }
  }

  return (primaryJson.hadiths ?? []).map((h) => ({
    hadithnumber: h.hadithnumber,
    text: h.text,
    arabicText: arabicMap.get(h.hadithnumber),
    grades: h.grades,
  }));
}
