import {
  deleteOfflineKeysByPrefix,
  getOfflineValue,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from './offlineStore';

export type TranslationLang = 'bn' | 'en' | 'ar' | 'ur' | 'id';

export interface TranslationEdition {
  id: string;
  nameBn: string;
  nameEn: string;
  translatorBn: string;
  translatorEn: string;
  lang: TranslationLang;
  provider: 'alquran' | 'quranenc' | 'bundled';
  apiSlug: string;
  approxSizeMb: number;
  isDefaultBundled?: boolean;
}

export const TRANSLATION_CATALOG: TranslationEdition[] = [
  {
    id: 'bn.bengali',
    nameBn: 'মুহিউদ্দীন খান',
    nameEn: 'Muhiuddin Khan (Bangla)',
    translatorBn: 'মাওলানা মুহিউদ্দীন খান',
    translatorEn: 'Maulana Muhiuddin Khan',
    lang: 'bn',
    provider: 'alquran',
    apiSlug: 'bn.bengali',
    approxSizeMb: 4.2,
    isDefaultBundled: true,
  },
  {
    id: 'bn.hoque',
    nameBn: 'ড. জহুরুল হক',
    nameEn: 'Dr. Zohurul Hoque',
    translatorBn: 'ড. জহুরুল হক',
    translatorEn: 'Dr. Zohurul Hoque',
    lang: 'bn',
    provider: 'alquran',
    apiSlug: 'bn.hoque',
    approxSizeMb: 4.1,
  },
  {
    id: 'bengali_zakaria',
    nameBn: 'ড. আবু বকর যাকারিয়া',
    nameEn: 'Dr. Abu Bakar Zakaria',
    translatorBn: 'ড. আবু বকর মুহাম্মাদ যাকারিয়া',
    translatorEn: 'Dr. Abu Bakar Zakaria',
    lang: 'bn',
    provider: 'quranenc',
    apiSlug: 'bengali_zakaria',
    approxSizeMb: 4.8,
  },
  {
    id: 'bengali_mokhtasar',
    nameBn: 'বায়ান ফাউন্ডেশন / আল-মুখতাসার',
    nameEn: 'Bayaan / Al-Mukhtasar (Bangla)',
    translatorBn: 'তাফসীর আল-মুখতাসার (বাংলা)',
    translatorEn: 'Al-Mukhtasar Bengali',
    lang: 'bn',
    provider: 'quranenc',
    apiSlug: 'bengali_mokhtasar',
    approxSizeMb: 5.2,
  },
  {
    id: 'en.sahih',
    nameBn: 'সহীহ ইন্টারন্যাশনাল',
    nameEn: 'Sahih International',
    translatorBn: 'সহীহ ইন্টারন্যাশনাল',
    translatorEn: 'Saheeh International',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.sahih',
    approxSizeMb: 3.6,
    isDefaultBundled: true,
  },
  {
    id: 'en.pickthall',
    nameBn: 'মারমাডিউক পিকথল',
    nameEn: 'Marmaduke Pickthall',
    translatorBn: 'মুহাম্মাদ মারমাডিউক পিকথল',
    translatorEn: 'Marmaduke Pickthall',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.pickthall',
    approxSizeMb: 3.5,
  },
  {
    id: 'en.yusufali',
    nameBn: 'আবদুল্লাহ ইউসুফ আলী',
    nameEn: 'Abdullah Yusuf Ali',
    translatorBn: 'আবদুল্লাহ ইউসুফ আলী',
    translatorEn: 'Abdullah Yusuf Ali',
    lang: 'en',
    provider: 'alquran',
    apiSlug: 'en.yusufali',
    approxSizeMb: 3.8,
  },
  {
    id: 'ur.jalandhry',
    nameBn: 'ফতেহ মুহাম্মাদ জালন্ধরী (উর্দু)',
    nameEn: 'Fateh Muhammad Jalandhry (Urdu)',
    translatorBn: 'মাওলানা ফতেহ মুহাম্মাদ জালন্ধরী',
    translatorEn: 'Fateh Muhammad Jalandhry',
    lang: 'ur',
    provider: 'alquran',
    apiSlug: 'ur.jalandhry',
    approxSizeMb: 4.0,
  },
  {
    id: 'id.indonesian',
    nameBn: 'কেমেনাগ আরআই (ইন্দোনেশিয়ান)',
    nameEn: 'Kemenag RI (Indonesian)',
    translatorBn: 'ধর্ম মন্ত্রণালয় ইন্দোনেশিয়া',
    translatorEn: 'Indonesian Ministry of Religious Affairs',
    lang: 'id',
    provider: 'alquran',
    apiSlug: 'id.indonesian',
    approxSizeMb: 3.7,
  },
];

const STORAGE_SELECTED_TRANSLATIONS = 'nq_selected_translations_v1';

export function loadSelectedTranslationIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SELECTED_TRANSLATIONS);
    if (!raw) return ['bn.bengali', 'en.sahih'];
    const arr = JSON.parse(raw) as unknown;
    if (Array.isArray(arr) && arr.length > 0) {
      return arr.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // ignore
  }
  return ['bn.bengali', 'en.sahih'];
}

export function saveSelectedTranslationIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_SELECTED_TRANSLATIONS, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore
  }
}

const memCache = new Map<string, Record<number, string>>();

export async function fetchTranslationSurah(
  editionId: string,
  surahNumber: number
): Promise<Record<number, string>> {
  const cacheKey = `tr:${editionId}:${surahNumber}`;
  const mem = memCache.get(cacheKey);
  if (mem) return mem;

  const idbHit = await getOfflineValue<Record<number, string>>('quran_surahs', cacheKey);
  if (idbHit && Object.keys(idbHit).length > 0) {
    memCache.set(cacheKey, idbHit);
    return idbHit;
  }

  const meta = TRANSLATION_CATALOG.find((t) => t.id === editionId);
  const slug = meta?.apiSlug || editionId;
  const map: Record<number, string> = {};

  if (meta?.provider === 'quranenc') {
    const res = await fetch(`https://quranenc.com/api/v1/translation/sura/${slug}/${surahNumber}`);
    if (!res.ok) throw new Error(`Translation fetch failed (${slug})`);
    const json = (await res.json()) as {
      result?: Array<{ aya?: string | number; translation?: string }>;
    };
    for (const row of json.result ?? []) {
      const ayahNum = Number(row.aya);
      if (ayahNum > 0 && row.translation) {
        map[ayahNum] = row.translation.trim();
      }
    }
  } else {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${slug}`);
    if (!res.ok) throw new Error(`Translation fetch failed (${slug})`);
    const json = (await res.json()) as {
      data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
    };
    for (const a of json.data?.ayahs ?? []) {
      if (a.numberInSurah > 0 && a.text) {
        map[a.numberInSurah] = a.text.trim();
      }
    }
  }

  if (Object.keys(map).length > 0) {
    memCache.set(cacheKey, map);
    void setOfflineValue('quran_surahs', cacheKey, map);
  }
  return map;
}

export async function getTranslationOfflineStats(
  editionId: string
): Promise<{ downloadedSurahs: number; totalSurahs: number; isComplete: boolean }> {
  const keys = await listOfflineKeys('quran_surahs');
  const prefix = `tr:${editionId}:`;
  const count = keys.filter((k) => k.startsWith(prefix)).length;
  return { downloadedSurahs: count, totalSurahs: 114, isComplete: count >= 114 };
}

export async function downloadFullTranslationOffline(
  editionId: string,
  onProgress?: (p: { done: number; total: number }) => void,
  signal?: AbortSignal
): Promise<number> {
  void requestPersistentStorage();
  const keys = new Set(
    (await listOfflineKeys('quran_surahs')).filter((k) => k.startsWith(`tr:${editionId}:`))
  );
  let done = 0;
  const todo: number[] = [];
  for (let s = 1; s <= 114; s++) {
    if (keys.has(`tr:${editionId}:${s}`)) {
      done += 1;
    } else {
      todo.push(s);
    }
  }
  onProgress?.({ done, total: 114 });
  const BATCH = 6;
  for (let i = 0; i < todo.length; i += BATCH) {
    if (signal?.aborted) break;
    const chunk = todo.slice(i, i + BATCH);
    await Promise.all(
      chunk.map(async (s) => {
        try {
          await fetchTranslationSurah(editionId, s);
        } catch {
          // continue remaining surahs
        } finally {
          done += 1;
          onProgress?.({ done, total: 114 });
        }
      })
    );
  }
  return done;
}

export async function deleteTranslationOffline(editionId: string): Promise<void> {
  await deleteOfflineKeysByPrefix('quran_surahs', `tr:${editionId}:`);
  for (const key of Array.from(memCache.keys())) {
    if (key.startsWith(`tr:${editionId}:`)) {
      memCache.delete(key);
    }
  }
}
