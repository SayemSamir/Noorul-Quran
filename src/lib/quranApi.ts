import type { AyahItem, HadithBook, HadithEntry, Reciter, SurahSummary, TafsirOption } from '../types';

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
let surahListCache: SurahSummary[] | null = null;

export async function fetchSurahList(): Promise<SurahSummary[]> {
  if (surahListCache) return surahListCache;
  const res = await fetch('https://api.alquran.cloud/v1/surah');
  if (!res.ok) throw new Error('Failed to load Surah directory');
  const json = (await res.json()) as { data: SurahSummary[] };
  surahListCache = json.data;
  return json.data;
}

export async function fetchSurahAyahs(surahNumber: number): Promise<AyahItem[]> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;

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
  return merged;
}

export function getAyahAudioUrl(reciter: Reciter, globalAyahNumber: number): string {
  const edition = reciter.edition || 'ar.alafasy';
  const bitrate = reciter.ayahBitrate || 128;
  return `https://cdn.islamic.network/quran/audio/${bitrate}/${edition}/${globalAyahNumber}.mp3`;
}

export async function resolveSurahAudioUrl(reciter: Reciter, surahNumber: number): Promise<string> {
  const key = `${reciter.id}:${surahNumber}`;
  const cached = surahAudioCache.get(key);
  if (cached) return cached;

  if (reciter.source === 'mp3quran' && reciter.mp3quranServer) {
    const base = reciter.mp3quranServer.endsWith('/')
      ? reciter.mp3quranServer
      : `${reciter.mp3quranServer}/`;
    const padded = String(surahNumber).padStart(3, '0');
    const url = `${base}${padded}.mp3`;
    surahAudioCache.set(key, url);
    return url;
  }

  if (reciter.source === 'qurancom' && reciter.quranComId) {
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/chapter_recitations/${reciter.quranComId}/${surahNumber}`
      );
      if (res.ok) {
        const json = (await res.json()) as { audio_file?: { audio_url?: string } };
        if (json.audio_file?.audio_url) {
          surahAudioCache.set(key, json.audio_file.audio_url);
          return json.audio_file.audio_url;
        }
      }
    } catch {
      // Fallback below
    }
  }

  const fallbackSlug = reciter.surahCdnSlug || reciter.edition || 'ar.alafasy';
  const fallbackUrl = `https://cdn.islamic.network/quran/audio-surah/128/${fallbackSlug}/${surahNumber}.mp3`;
  surahAudioCache.set(key, fallbackUrl);
  return fallbackUrl;
}

export async function fetchSurahTafsir(
  slug: string,
  surahNumber: number
): Promise<Record<number, string>> {
  const key = `${slug}:${surahNumber}`;
  const cached = tafsirCache.get(key);
  if (cached) return cached;

  const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${slug}/${surahNumber}.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Tafsir unavailable (${slug} / Surah ${surahNumber})`);
  const json = (await res.json()) as {
    ayahs?: Array<{ ayah: number; text: string }>;
  };
  const map: Record<number, string> = {};
  for (const item of json.ayahs ?? []) {
    map[item.ayah] = item.text;
  }
  tafsirCache.set(key, map);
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
