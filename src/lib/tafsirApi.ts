import {
  deleteOfflineKeysByPrefix,
  getOfflineValue,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from './offlineStore';

export type TafsirLang = 'bn' | 'en' | 'ar' | 'id' | 'ru' | 'ur';

export interface TafsirSourceMeta {
  id: string;
  lang: TafsirLang;
  name: string;
  shortName: string;
  author: string;
  provider: string;
  sourceType: 'offline-tafhim' | 'spa5k' | 'equran-id' | 'quranmazid' | 'quran-com';
  spa5kSlug?: string;
  quranMazidSlug?: string;
  quranComId?: number;
  equranId?: boolean;
  fromQuranMazid?: boolean;
}

export interface TafsirVerseRange {
  start: number;
  end: number;
  label: string;
}

export interface TafsirEntryResult {
  sourceId: string;
  lang: TafsirLang;
  surahNumber: number;
  ayahNumber: number;
  startAyah?: number;
  endAyah?: number;
  verseRangeLabel: string;
  html: string;
  plainText: string;
  bookName: string;
  author: string;
  provider: string;
  status: 'ok' | 'unavailable';
  fromOffline?: boolean;
}

interface StoredTafsirSurahRecord {
  sourceId: string;
  surahNumber: number;
  ayahs: Record<number, string>;
  ranges?: Record<number, TafsirVerseRange>;
  bytes: number;
  updatedAt: number;
}

export interface TafsirOfflineStats {
  sourceId: string;
  downloadedSurahs: number;
  totalSurahs: number;
  bytes: number;
  isComplete: boolean;
}

export interface TafsirDownloadProgress {
  sourceId: string;
  done: number;
  total: number;
  bytes: number;
  currentSurah: number;
  skipped: number;
  failed: number;
}

export const TAFSIR_LANG_META: Record<
  TafsirLang,
  { labelBn: string; labelEn: string; nativeLabel: string; badge: string; rtl: boolean }
> = {
  bn: { labelBn: 'বাংলা', labelEn: 'Bangla', nativeLabel: 'বাংলা তাফসীর', badge: 'বাংলা', rtl: false },
  ar: { labelBn: 'আরবি', labelEn: 'Arabic', nativeLabel: 'التفسير العربي', badge: 'العربية', rtl: true },
  en: { labelBn: 'ইংরেজি', labelEn: 'English', nativeLabel: 'English Tafsir', badge: 'EN', rtl: false },
  id: { labelBn: 'ইন্দোনেশিয়ান', labelEn: 'Indonesian', nativeLabel: 'Tafsir Indonesia', badge: 'ID', rtl: false },
  ru: { labelBn: 'রাশিয়ান', labelEn: 'Russian', nativeLabel: 'Тафсир на русском', badge: 'RU', rtl: false },
  ur: { labelBn: 'উর্দু', labelEn: 'Urdu', nativeLabel: 'اردو تفسیر', badge: 'اردو', rtl: true },
};

export const ALL_TAFSIR_LANGS: readonly TafsirLang[] = ['bn', 'ar', 'en', 'id', 'ru', 'ur'];

/**
 * 29 Verified Authentic Tafsir sources:
 * - Includes ALL 24 QuranMazid requested Tafsirs (9 AR, 9 BN, 1 EN, 2 ID, 1 RU, 2 UR)
 * - Plus 5 verified existing Tafsirs kept (Tafhimul Quran BN, Ma'arif al-Qur'an EN,
 *   Tazkirul Quran EN, Al-Jalalayn EN, Al-Jalalayn AR)
 * Every source supports full 114-surah offline caching into IndexedDB.
 */
export const VERIFIED_TAFSIR_SOURCES: TafsirSourceMeta[] = [
  // =========================================================================
  // Bengali sources (10): 1 bundled offline + all 9 requested from QuranMazid
  // =========================================================================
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
    name: 'Ibn Kathir Full — ইবনে কাসীর (বাংলা)',
    shortName: 'Ibn Kathir Full',
    author: 'হাফিজ ইবনে কাসীর · তাওহীদ পাবলিকেশন',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'bn-tafseer-ibn-e-kaseer',
    quranComId: 164,
    fromQuranMazid: true,
  },
  {
    id: 'bn-abu-bakr-zakaria',
    lang: 'bn',
    name: 'Tafsir Abu Bakar Zakaria — আবু বকর যাকারিয়া',
    shortName: 'Abu Bakar Zakaria',
    author: 'ড. আবু বকর মুহাম্মাদ যাকারিয়া',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'bn-tafsir-abu-bakr-zakaria',
    quranComId: 166,
    fromQuranMazid: true,
  },
  {
    id: 'bn-ahsanul-bayaan',
    lang: 'bn',
    name: 'Tafsir Ahsanul Bayaan — আহসানুল বায়ান',
    shortName: 'Ahsanul Bayaan',
    author: 'বায়ান ফাউন্ডেশন',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'bn-tafsir-ahsanul-bayaan',
    quranComId: 165,
    fromQuranMazid: true,
  },
  {
    id: 'bn-fathul-majid',
    lang: 'bn',
    name: 'Tafsir Fathul Mazid — ফাতহুল মাজীদ',
    shortName: 'Fathul Mazid',
    author: 'আবদুর রহমান বিন হাসান আলে-শাইখ',
    provider: 'QuranMazid (পূর্ণ ১১৪ সূরা)',
    sourceType: 'quranmazid',
    quranMazidSlug: 'bn-tafsir-fathul-mazid',
    // Audit note: spa5k tafisr-fathul-majid-bn is missing Surah 114 & part of Surah 1; keep only as emergency fallback.
    spa5kSlug: 'tafisr-fathul-majid-bn',
    quranComId: 381,
    fromQuranMazid: true,
  },
  {
    id: 'bn-at-tafsir-muassar',
    lang: 'bn',
    name: 'At-Tafsir Muassar — আত-তাফসীর আল-মুয়াসসার',
    shortName: 'At-Tafsir Muassar',
    author: 'বাদশাহ ফাহদ কুরআন প্রিন্টিং কমপ্লেক্স (অনুবাদ)',
    provider: 'QuranMazid',
    sourceType: 'quranmazid',
    quranMazidSlug: 'bn-at-tafsir-muassar',
    fromQuranMazid: true,
  },
  {
    id: 'bn-be-kalamir-rahman',
    lang: 'bn',
    name: 'Be Kalamir Rahman — বি কালামির রহমান',
    shortName: 'Be Kalamir Rahman',
    author: 'তাফসীর বি কালামির রহমান (বাংলা)',
    provider: 'QuranMazid',
    sourceType: 'quranmazid',
    quranMazidSlug: 'bn-be-kalamir-rahman',
    fromQuranMazid: true,
  },
  {
    id: 'bn-taisirul-quran',
    lang: 'bn',
    name: 'Taisirul Quran — তাইসীরুল কুরআন',
    shortName: 'Taisirul Quran',
    author: 'তাওহীদ পাবলিকেশন',
    provider: 'QuranMazid',
    sourceType: 'quranmazid',
    quranMazidSlug: 'bn-taisirul-quran',
    fromQuranMazid: true,
  },
  {
    id: 'bn-abu-bakar-zakaria-old',
    lang: 'bn',
    name: 'Tafsir Abu Bakar Zakaria (Old) — পুরাতন সংস্করণ',
    shortName: 'Abu Bakar Zakaria (Old)',
    author: 'ড. আবু বকর মুহাম্মাদ যাকারিয়া',
    provider: 'QuranMazid',
    sourceType: 'quranmazid',
    quranMazidSlug: 'bn-tafsir-abu-bakar-zakaria-old',
    fromQuranMazid: true,
  },
  {
    id: 'bn-ibn-kathir-full-old',
    lang: 'bn',
    name: 'Ibn Kathir Full (Old) — পুরাতন সংস্করণ',
    shortName: 'Ibn Kathir Full (Old)',
    author: 'হাফিজ ইবনে কাসীর (রহ.)',
    provider: 'QuranMazid',
    sourceType: 'quranmazid',
    quranMazidSlug: 'bn-ibn-kathir-full-old',
    fromQuranMazid: true,
  },

  // =========================================================================
  // Arabic sources (10): all 9 requested from QuranMazid + existing Al-Jalalayn
  // =========================================================================
  {
    id: 'ar-baghawi',
    lang: 'ar',
    name: 'Baghawy Tafseer — تفسير البغوي',
    shortName: 'Baghawy Tafseer',
    author: 'ইমাম আল-বাগাভী (রহ.)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafsir-al-baghawi',
    quranComId: 94,
    fromQuranMazid: true,
  },
  {
    id: 'ar-qasim-daas',
    lang: 'ar',
    name: "Qasim Hamidan Da's — إعراب القرآن للدعاس",
    shortName: "Qasim Hamidan Da's",
    author: 'قاسم حميدان دعاس (কাসিম হামিদান দা’আস)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'alrab-al-quran-li-da-as',
    fromQuranMazid: true,
  },
  {
    id: 'ar-ibn-kathir',
    lang: 'ar',
    name: 'Ibn Kathir — تفسير ابن كثير',
    shortName: 'Ibn Kathir (AR)',
    author: 'হাফিজ ইবনে কাসীর (রহ.)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafsir-ibn-kathir',
    quranComId: 14,
    fromQuranMazid: true,
  },
  {
    id: 'ar-muyassar',
    lang: 'ar',
    name: 'Muyassar Tafseer — التفسير الميسر',
    shortName: 'Muyassar Tafseer',
    author: 'مجمع الملك فهد (বাদশাহ ফাহদ কমপ্লেক্স)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafsir-muyassar',
    quranComId: 16,
    fromQuranMazid: true,
  },
  {
    id: 'ar-qurtubi',
    lang: 'ar',
    name: 'Qurtubi Tafseer — تفسير القرطبي',
    shortName: 'Qurtubi Tafseer',
    author: 'ইমাম আল-কুরতুবী (রহ.)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafseer-al-qurtubi',
    quranComId: 90,
    fromQuranMazid: true,
  },
  {
    id: 'ar-saddi',
    lang: 'ar',
    name: 'Sa3di Tafseer — تفسير السعدي',
    shortName: 'Sa3di Tafseer',
    author: 'ইমাম আবদুর রহমান আস-সা’দী (রহ.)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    // Audit upgrade: ar-tafsir-as-saadi has all 286/286 ayahs in Surah 2 (ar-tafseer-al-saddi only had 282).
    spa5kSlug: 'ar-tafsir-as-saadi',
    quranComId: 91,
    fromQuranMazid: true,
  },
  {
    id: 'ar-tabari',
    lang: 'ar',
    name: 'Tabari Tafseer — تفسير الطبري',
    shortName: 'Tabari Tafseer',
    author: 'ইমাম ইবনে জারীর আত-তাবারী (রহ.)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafsir-al-tabari',
    quranComId: 15,
    fromQuranMazid: true,
  },
  {
    id: 'ar-tanweer',
    lang: 'ar',
    name: 'Tanweer Tafseer — التحرير والتنوير',
    shortName: 'Tanweer Tafseer',
    author: 'ইমাম ইবনে আশুর (রহ.)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafseer-tahrir-al-tanwir',
    fromQuranMazid: true,
  },
  {
    id: 'ar-wasit',
    lang: 'ar',
    name: 'Waseet Tafseer — التفسير الوسيط',
    shortName: 'Waseet Tafseer',
    author: 'ড. মুহাম্মাদ সাইয়েদ তানতাবী',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafsir-al-wasit',
    quranComId: 93,
    fromQuranMazid: true,
  },
  {
    id: 'ar-jalalayn',
    lang: 'ar',
    name: 'تفسير الجلالين — আল-জালালাইন',
    shortName: 'Al-Jalalayn (AR)',
    author: 'জালালুদ্দীন আল-মাহাল্লী ও আস-সুয়ূতী',
    provider: 'Tafsir API (jsDelivr)',
    sourceType: 'spa5k',
    spa5kSlug: 'ar-tafsir-al-jalalayn',
  },

  // =========================================================================
  // English sources (4): Ibn Kathir requested + 3 verified existing kept
  // =========================================================================
  {
    id: 'en-ibn-kathir',
    lang: 'en',
    name: 'Ibn Kathir (Abridged)',
    shortName: 'Ibn Kathir',
    author: 'Hafiz Ibn Kathir',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'en-tafisr-ibn-kathir',
    quranComId: 169,
    fromQuranMazid: true,
  },
  {
    id: 'en-maarif-ul-quran',
    lang: 'en',
    name: "Ma'arif al-Qur'an",
    shortName: "Ma'arif al-Qur'an",
    author: 'Mufti Muhammad Shafi',
    provider: 'Tafsir API / Quran.com',
    sourceType: 'spa5k',
    spa5kSlug: 'en-tafsir-maarif-ul-quran',
    quranComId: 168,
  },
  {
    id: 'en-tazkirul-quran',
    lang: 'en',
    name: 'Tazkirul Quran',
    shortName: 'Tazkirul Quran',
    author: 'Maulana Wahiduddin Khan',
    provider: 'Tafsir API / Quran.com',
    sourceType: 'spa5k',
    spa5kSlug: 'tazkirul-quran-en',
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

  // =========================================================================
  // Indonesian sources (2): both requested from QuranMazid
  // =========================================================================
  {
    id: 'in-tafsir-ibn-kathir',
    lang: 'id',
    name: 'Tafsir Ibn Kathir (Indonesia)',
    shortName: 'Tafsir Ibn Kathir',
    author: 'Al-Hafiz Ibnu Katsir',
    provider: 'QuranMazid',
    sourceType: 'quranmazid',
    quranMazidSlug: 'in-tafsir-ibn-kathir',
    fromQuranMazid: true,
  },
  {
    id: 'in-tafsir-kemenag-ri',
    lang: 'id',
    name: 'Tafsir Kemenag RI',
    shortName: 'Tafsir Kemenag RI',
    author: 'Kementerian Agama Republik Indonesia',
    provider: 'QuranMazid / EQuran.id',
    sourceType: 'equran-id',
    equranId: true,
    fromQuranMazid: true,
  },

  // =========================================================================
  // Russian sources (1): requested from QuranMazid
  // =========================================================================
  {
    id: 'ru-tafsir-as-saadis',
    lang: 'ru',
    name: "Tafsir as-Saadi's — Тафсир ас-Саади",
    shortName: "Tafsir as-Saadi's",
    author: 'Абд ар-Рахман ас-Саади',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ru-tafseer-al-saddi',
    quranComId: 170,
    fromQuranMazid: true,
  },

  // =========================================================================
  // Urdu sources (2): both requested from QuranMazid
  // =========================================================================
  {
    id: 'ur-tafsir-ahsanul-bayaan',
    lang: 'ur',
    name: 'Tafsir Ahsanul Bayaan — تفسیر احسن البیان',
    shortName: 'Ahsanul Bayaan',
    author: 'حافظ صلاح الدین یوسف (دارالسلام)',
    provider: 'QuranMazid',
    sourceType: 'quranmazid',
    quranMazidSlug: 'ur-tafsir-ahsanul-bayaan',
    fromQuranMazid: true,
  },
  {
    id: 'ur-tafsir-ibn-kathir',
    lang: 'ur',
    name: 'Tafsir Ibn Kathir — تفسیر ابن کثیر',
    shortName: 'Ibn Kathir (UR)',
    author: 'حافظ ابن کثیر (رحمہ اللہ)',
    provider: 'QuranMazid / Tafsir API',
    sourceType: 'spa5k',
    spa5kSlug: 'ur-tafseer-ibn-e-kaseer',
    quranComId: 160,
    fromQuranMazid: true,
  },
];

export const BN_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'bn');
export const EN_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'en');
export const AR_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'ar');
export const ID_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'id');
export const RU_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'ru');
export const UR_TAFSIR_SOURCES = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === 'ur');

export function getTafsirSourcesByLang(lang: TafsirLang): TafsirSourceMeta[] {
  return VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === lang);
}

const STORAGE_SOURCE_KEYS: Record<TafsirLang, string> = {
  bn: 'noorul_tafsir_bn_source_v1',
  en: 'noorul_tafsir_en_source_v1',
  ar: 'noorul_tafsir_ar_source_v1',
  id: 'noorul_tafsir_id_source_v1',
  ru: 'noorul_tafsir_ru_source_v1',
  ur: 'noorul_tafsir_ur_source_v1',
};
const STORAGE_CACHE_PREFIX = 'noorul_tafsir_entry_v1:';
const STORAGE_TAFSIR_META_BYTES = 'noorul_tafsir_bytes_v1';

export function getTafsirSourceMeta(sourceId: string): TafsirSourceMeta | undefined {
  return VERIFIED_TAFSIR_SOURCES.find((s) => s.id === sourceId);
}

export function getDefaultTafsirSourceId(lang: TafsirLang): string {
  switch (lang) {
    case 'bn':
      return 'bn-tafhim';
    case 'en':
      return 'en-ibn-kathir';
    case 'ar':
      return 'ar-muyassar';
    case 'id':
      return 'in-tafsir-kemenag-ri';
    case 'ru':
      return 'ru-tafsir-as-saadis';
    case 'ur':
      return 'ur-tafsir-ibn-kathir';
  }
}

export function loadSelectedTafsirSourceId(lang: TafsirLang): string {
  const fallback = getDefaultTafsirSourceId(lang);
  try {
    const raw = localStorage.getItem(STORAGE_SOURCE_KEYS[lang]);
    if (!raw) return fallback;
    const found = VERIFIED_TAFSIR_SOURCES.find((s) => s.id === raw && s.lang === lang);
    return found ? found.id : fallback;
  } catch {
    return fallback;
  }
}

export function saveSelectedTafsirSourceId(lang: TafsirLang, sourceId: string): void {
  try {
    localStorage.setItem(STORAGE_SOURCE_KEYS[lang], sourceId);
  } catch {
    // ignore quota errors
  }
}

const memoryEntryCache = new Map<string, TafsirEntryResult>();
const memorySurahCache = new Map<string, StoredTafsirSurahRecord>();
const inflightSurahRequests = new Map<string, Promise<StoredTafsirSurahRecord | null>>();
const inflightAyahRequests = new Map<string, Promise<TafsirEntryResult>>();

function ayahCacheKey(sourceId: string, surahNumber: number, ayahNumber: number): string {
  return `${sourceId}:${surahNumber}:${ayahNumber}`;
}

function surahStoreKey(sourceId: string, surahNumber: number): string {
  return `${sourceId}:${surahNumber}`;
}

function readLegacyLocalEntry(key: string): TafsirEntryResult | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TafsirEntryResult;
    if (!parsed || typeof parsed.html !== 'string' || typeof parsed.plainText !== 'string') {
      return null;
    }
    return { ...parsed, fromOffline: true };
  } catch {
    return null;
  }
}

function readMetaBytesMap(): Record<string, Record<string, number>> {
  try {
    const raw = localStorage.getItem(STORAGE_TAFSIR_META_BYTES);
    return raw ? (JSON.parse(raw) as Record<string, Record<string, number>>) : {};
  } catch {
    return {};
  }
}

function recordSurahBytes(sourceId: string, surahNumber: number, bytes: number): void {
  try {
    const map = readMetaBytesMap();
    if (!map[sourceId]) map[sourceId] = {};
    map[sourceId][String(surahNumber)] = bytes;
    localStorage.setItem(STORAGE_TAFSIR_META_BYTES, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function removeSourceBytesMeta(sourceId: string): void {
  try {
    const map = readMetaBytesMap();
    delete map[sourceId];
    localStorage.setItem(STORAGE_TAFSIR_META_BYTES, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripHtmlToPlainText(raw: string): string {
  const withBreaks = String(raw || '')
    .replace(/<\/?(h[1-6]|p|div|li|blockquote)[^>]*>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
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
  // If upstream returned safe structural markup without scripts/handlers, preserve basic blocks
  if (/<(p|h[1-6]|div|br|li|blockquote)\b/i.test(normalized)) {
    return normalized
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paragraphs.map((p) => `<p>${escapeHtmlText(p).replace(/\n/g, '<br/>')}</p>`).join('');
}

function parseVerseRangeFromObject(
  versesObj: Record<string, unknown> | undefined,
  surahNumber: number,
  ayahNumber: number
): TafsirVerseRange {
  const fallback: TafsirVerseRange = {
    start: ayahNumber,
    end: ayahNumber,
    label: `${surahNumber}:${ayahNumber}`,
  };
  if (!versesObj || typeof versesObj !== 'object') return fallback;
  const sameSurahAyahs = Object.keys(versesObj)
    .filter((k) => /^\d+:\d+$/.test(k))
    .map((k) => {
      const [s, a] = k.split(':').map(Number);
      return { s, a };
    })
    .filter((item) => item.s === surahNumber && Number.isFinite(item.a))
    .map((item) => item.a)
    .sort((a, b) => a - b);
  if (sameSurahAyahs.length === 0) return fallback;
  const start = sameSurahAyahs[0];
  const end = sameSurahAyahs[sameSurahAyahs.length - 1];
  return {
    start,
    end,
    label: start === end ? `${surahNumber}:${start}` : `${surahNumber}:${start}–${end}`,
  };
}

export function formatVerseRangeLabel(
  versesObj: Record<string, unknown> | undefined,
  surahNumber: number,
  ayahNumber: number
): string {
  return parseVerseRangeFromObject(versesObj, surahNumber, ayahNumber).label;
}

/**
 * Fetches an entire Surah from Quran.com v4 tafsir API (handling pagination)
 * and resolves BOTH first-verse-anchored (e.g. Ibn Kathir 164/169) and
 * last-verse-anchored (e.g. Fathul Majid 381) multi-ayah commentary groups.
 */
async function fetchQuranComChapterTafsir(
  quranComId: number,
  surahNumber: number,
  signal?: AbortSignal
): Promise<{
  ayahs: Record<number, string>;
  ranges: Record<number, TafsirVerseRange>;
  bytes: number;
} | null> {
  const rows: Array<{ verseNum: number; text: string }> = [];
  let page = 1;
  let totalPages = 1;
  let totalBytes = 0;

  while (page <= totalPages && page <= 12) {
    const url = `https://api.quran.com/api/v4/tafsirs/${quranComId}/by_chapter/${surahNumber}?per_page=50&page=${page}`;
    const res = await fetch(url, { signal: signal ?? AbortSignal.timeout(16000) });
    if (!res.ok) break;
    const raw = await res.text();
    totalBytes += raw.length;
    const json = JSON.parse(raw) as {
      tafsirs?: Array<{ verse_key?: string; text?: string }>;
      pagination?: { total_pages?: number };
    };
    const items = Array.isArray(json.tafsirs) ? json.tafsirs : [];
    for (const item of items) {
      const key = String(item.verse_key ?? '');
      const parts = key.split(':');
      if (parts.length !== 2 || Number(parts[0]) !== surahNumber) continue;
      const verseNum = Number(parts[1]);
      if (!Number.isFinite(verseNum) || verseNum < 1) continue;
      rows.push({ verseNum, text: String(item.text ?? '').trim() });
    }
    totalPages = Number(json.pagination?.total_pages ?? 1) || 1;
    page += 1;
  }

  if (rows.length === 0) return null;
  rows.sort((a, b) => a.verseNum - b.verseNum);

  const nonEmpty = rows.filter((r) => r.text.length > 0);
  if (nonEmpty.length === 0) return null;

  const ayahs: Record<number, string> = {};
  const ranges: Record<number, TafsirVerseRange> = {};

  // Detect whether grouped commentaries anchor on the first verse or last verse
  const maxVerse = rows[rows.length - 1].verseNum;
  const firstHasText = nonEmpty[0].verseNum === rows[0].verseNum;
  const lastHasText = nonEmpty[nonEmpty.length - 1].verseNum === maxVerse;
  const anchorAtEnd = !firstHasText && lastHasText;

  if (nonEmpty.length === rows.length) {
    // Per-ayah tafsir (e.g., Ahsanul Bayaan, Abu Bakr Zakaria)
    for (const row of nonEmpty) {
      ayahs[row.verseNum] = row.text;
      ranges[row.verseNum] = {
        start: row.verseNum,
        end: row.verseNum,
        label: `${surahNumber}:${row.verseNum}`,
      };
    }
  } else if (anchorAtEnd) {
    // Last-verse-anchored multi-ayah groups (e.g., Fathul Majid 381: 67:5 covers 1–5)
    let groupStart = rows[0].verseNum;
    for (const group of nonEmpty) {
      const groupEnd = group.verseNum;
      const range: TafsirVerseRange = {
        start: groupStart,
        end: groupEnd,
        label:
          groupStart === groupEnd
            ? `${surahNumber}:${groupStart}`
            : `${surahNumber}:${groupStart}–${groupEnd}`,
      };
      for (let v = groupStart; v <= groupEnd; v++) {
        ayahs[v] = group.text;
        ranges[v] = range;
      }
      groupStart = groupEnd + 1;
    }
  } else {
    // First-verse-anchored multi-ayah groups (e.g., Ibn Kathir 164/169: 67:1 covers 1–5)
    for (let i = 0; i < nonEmpty.length; i++) {
      const groupStart = nonEmpty[i].verseNum;
      const nextStart = i + 1 < nonEmpty.length ? nonEmpty[i + 1].verseNum : maxVerse + 1;
      const groupEnd = Math.max(groupStart, nextStart - 1);
      const range: TafsirVerseRange = {
        start: groupStart,
        end: groupEnd,
        label:
          groupStart === groupEnd
            ? `${surahNumber}:${groupStart}`
            : `${surahNumber}:${groupStart}–${groupEnd}`,
      };
      for (let v = groupStart; v <= groupEnd; v++) {
        ayahs[v] = nonEmpty[i].text;
        ranges[v] = range;
      }
    }
  }

  return { ayahs, ranges, bytes: totalBytes };
}

function parseSpa5kSurahPayload(payload: unknown): Record<number, string> {
  const map: Record<number, string> = {};
  if (Array.isArray(payload)) {
    payload.forEach((item, idx) => {
      if (item && typeof item === 'object') {
        const obj = item as { ayah?: number; text?: string };
        const num = typeof obj.ayah === 'number' && obj.ayah > 0 ? obj.ayah : idx + 1;
        if (typeof obj.text === 'string' && obj.text.trim()) {
          map[num] = obj.text.trim();
        }
      }
    });
    return map;
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as { ayahs?: Array<{ ayah?: number; text?: string }> };
    if (Array.isArray(obj.ayahs)) {
      obj.ayahs.forEach((item, idx) => {
        const num = typeof item.ayah === 'number' && item.ayah > 0 ? item.ayah : idx + 1;
        if (typeof item.text === 'string' && item.text.trim()) {
          map[num] = item.text.trim();
        }
      });
    }
  }
  return map;
}

function parseEquranIdSurahPayload(payload: unknown): Record<number, string> {
  const map: Record<number, string> = {};
  if (!payload || typeof payload !== 'object') return map;
  const data = (payload as { data?: { tafsir?: Array<{ ayat?: number; teks?: string }> } }).data;
  if (!data || !Array.isArray(data.tafsir)) return map;
  data.tafsir.forEach((item, idx) => {
    const num = typeof item.ayat === 'number' && item.ayat > 0 ? item.ayat : idx + 1;
    if (typeof item.teks === 'string' && item.teks.trim()) {
      map[num] = item.teks.trim();
    }
  });
  return map;
}

function parseQuranMazidSurahPayload(payload: unknown): Record<number, string> {
  const map: Record<number, string> = {};
  if (!payload || typeof payload !== 'object') return map;
  const ayahs = (payload as { ayahs?: Record<string, unknown> }).ayahs;
  if (!ayahs || typeof ayahs !== 'object') return map;
  for (const [k, v] of Object.entries(ayahs)) {
    const num = Number.parseInt(k, 10);
    if (Number.isFinite(num) && num > 0 && typeof v === 'string' && v.trim()) {
      map[num] = v.trim();
    }
  }
  return map;
}

/**
 * Fetches & persists an entire Surah's Tafsir bundle into IndexedDB.
 * Supports spa5k CDN, EQuran.id (Kemenag RI), and the QuranMazid proxy seamlessly.
 */
export async function fetchAndCacheTafsirSurah(
  sourceId: string,
  surahNumber: number,
  signal?: AbortSignal
): Promise<StoredTafsirSurahRecord | null> {
  const meta = getTafsirSourceMeta(sourceId);
  if (!meta || meta.sourceType === 'offline-tafhim') return null;

  const sKey = surahStoreKey(sourceId, surahNumber);
  const mem = memorySurahCache.get(sKey);
  if (mem) return mem;

  const idbHit = await getOfflineValue<StoredTafsirSurahRecord>('tafsir_surahs', sKey);
  if (idbHit && idbHit.ayahs && Object.keys(idbHit.ayahs).length > 0) {
    memorySurahCache.set(sKey, idbHit);
    return idbHit;
  }

  const inflight = inflightSurahRequests.get(sKey);
  if (inflight) return inflight;

  const p = (async (): Promise<StoredTafsirSurahRecord | null> => {
    let ayahs: Record<number, string> = {};
    let byteCount = 0;

    if (meta.sourceType === 'equran-id') {
      const url = `https://equran.id/api/v2/tafsir/${surahNumber}`;
      const res = await fetch(url, { signal: signal ?? AbortSignal.timeout(18000) });
      if (!res.ok) return null;
      const rawText = await res.text();
      ayahs = parseEquranIdSurahPayload(JSON.parse(rawText));
      byteCount = rawText.length;
    } else if (meta.sourceType === 'quranmazid' && meta.quranMazidSlug) {
      const url = `/api/tafsir/quranmazid/surah?slug=${encodeURIComponent(
        meta.quranMazidSlug
      )}&surah=${surahNumber}`;
      const res = await fetch(url, { signal: signal ?? AbortSignal.timeout(90000) });
      if (res.ok) {
        const rawText = await res.text();
        ayahs = parseQuranMazidSurahPayload(JSON.parse(rawText));
        byteCount = rawText.length;
      }
      // Emergency fallback for bn-fathul-majid on static builds without proxy
      if (Object.keys(ayahs).length === 0 && meta.spa5kSlug) {
        const fallbackUrl = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${meta.spa5kSlug}/${surahNumber}.json`;
        const fbRes = await fetch(fallbackUrl, { signal: signal ?? AbortSignal.timeout(15000) });
        if (fbRes.ok) {
          const rawText = await fbRes.text();
          ayahs = parseSpa5kSurahPayload(JSON.parse(rawText));
          byteCount = rawText.length;
        }
      }
    } else if (meta.spa5kSlug) {
      const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${meta.spa5kSlug}/${surahNumber}.json`;
      const res = await fetch(url, { signal: signal ?? AbortSignal.timeout(18000) });
      if (!res.ok) return null;
      const rawText = await res.text();
      ayahs = parseSpa5kSurahPayload(JSON.parse(rawText));
      byteCount = rawText.length;
    } else {
      return null;
    }

    if (Object.keys(ayahs).length === 0) return null;

    const record: StoredTafsirSurahRecord = {
      sourceId,
      surahNumber,
      ayahs,
      bytes: byteCount || JSON.stringify(ayahs).length,
      updatedAt: Date.now(),
    };
    memorySurahCache.set(sKey, record);
    await setOfflineValue('tafsir_surahs', sKey, record);
    recordSurahBytes(sourceId, surahNumber, record.bytes);
    return record;
  })()
    .catch(() => null)
    .finally(() => {
      inflightSurahRequests.delete(sKey);
    });

  inflightSurahRequests.set(sKey, p);
  return p;
}

export async function getTafsirOfflineStats(sourceId: string): Promise<TafsirOfflineStats> {
  if (sourceId === 'bn-tafhim') {
    return {
      sourceId,
      downloadedSurahs: 114,
      totalSurahs: 114,
      bytes: 23 * 1024 * 1024,
      isComplete: true,
    };
  }
  const keys = await listOfflineKeys('tafsir_surahs');
  const prefix = `${sourceId}:`;
  const matching = keys.filter((k) => k.startsWith(prefix));
  const bytesMap = readMetaBytesMap()[sourceId] || {};
  let totalBytes = 0;
  for (const k of matching) {
    const surahNum = k.slice(prefix.length);
    totalBytes += Number(bytesMap[surahNum] || 0);
  }
  return {
    sourceId,
    downloadedSurahs: matching.length,
    totalSurahs: 114,
    bytes: totalBytes,
    isComplete: matching.length >= 114,
  };
}

export async function getAllTafsirOfflineStats(): Promise<Record<string, TafsirOfflineStats>> {
  const keys = await listOfflineKeys('tafsir_surahs');
  const bytesMap = readMetaBytesMap();
  const counts: Record<string, Set<string>> = {};
  for (const k of keys) {
    const idx = k.lastIndexOf(':');
    if (idx <= 0) continue;
    const sId = k.slice(0, idx);
    const surahStr = k.slice(idx + 1);
    if (!counts[sId]) counts[sId] = new Set();
    counts[sId].add(surahStr);
  }
  const out: Record<string, TafsirOfflineStats> = {};
  for (const src of VERIFIED_TAFSIR_SOURCES) {
    if (src.sourceType === 'offline-tafhim') {
      out[src.id] = {
        sourceId: src.id,
        downloadedSurahs: 114,
        totalSurahs: 114,
        bytes: 23 * 1024 * 1024,
        isComplete: true,
      };
      continue;
    }
    const set = counts[src.id];
    const bMap = bytesMap[src.id] || {};
    let bytes = 0;
    if (set) {
      set.forEach((sn) => {
        bytes += Number(bMap[sn] || 0);
      });
    }
    out[src.id] = {
      sourceId: src.id,
      downloadedSurahs: set ? set.size : 0,
      totalSurahs: 114,
      bytes,
      isComplete: set ? set.size >= 114 : false,
    };
  }
  return out;
}

export async function downloadFullTafsirOffline(
  sourceId: string,
  onProgress?: (p: TafsirDownloadProgress) => void,
  signal?: AbortSignal
): Promise<TafsirOfflineStats> {
  const meta = getTafsirSourceMeta(sourceId);
  if (!meta || meta.sourceType === 'offline-tafhim') {
    return getTafsirOfflineStats(sourceId);
  }

  void requestPersistentStorage();

  const existingKeys = new Set(
    (await listOfflineKeys('tafsir_surahs')).filter((k) => k.startsWith(`${sourceId}:`))
  );
  const bytesMap = readMetaBytesMap()[sourceId] || {};
  let totalBytes = 0;
  let done = 0;
  let skipped = 0;
  let failed = 0;

  for (const k of existingKeys) {
    totalBytes += Number(bytesMap[k.slice(sourceId.length + 1)] || 0);
  }

  const todo: number[] = [];
  for (let s = 1; s <= 114; s++) {
    if (existingKeys.has(`${sourceId}:${s}`)) {
      done += 1;
      skipped += 1;
    } else {
      todo.push(s);
    }
  }

  onProgress?.({
    sourceId,
    done,
    total: 114,
    bytes: totalBytes,
    currentSurah: todo[0] || 114,
    skipped,
    failed,
  });

  // Gentler concurrency for server-proxied QuranMazid tafsirs, fast batching for CDN sources
  const BATCH_SIZE = meta.sourceType === 'quranmazid' ? 2 : 4;
  const retryList: number[] = [];

  for (let i = 0; i < todo.length; i += BATCH_SIZE) {
    if (signal?.aborted) break;
    const batch = todo.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map((surahNum) => fetchAndCacheTafsirSurah(sourceId, surahNum, signal))
    );
    results.forEach((rec, idx) => {
      if (rec) {
        totalBytes += rec.bytes;
        done += 1;
      } else {
        retryList.push(batch[idx]);
      }
      onProgress?.({
        sourceId,
        done,
        total: 114,
        bytes: totalBytes,
        currentSurah: batch[idx],
        skipped,
        failed: retryList.length,
      });
    });
  }

  // One automatic retry pass for transient network glitches
  if (!signal?.aborted && retryList.length > 0) {
    failed = 0;
    for (const surahNum of retryList) {
      if (signal?.aborted) break;
      const rec = await fetchAndCacheTafsirSurah(sourceId, surahNum, signal);
      if (rec) {
        totalBytes += rec.bytes;
        done += 1;
      } else {
        failed += 1;
      }
      onProgress?.({
        sourceId,
        done,
        total: 114,
        bytes: totalBytes,
        currentSurah: surahNum,
        skipped,
        failed,
      });
    }
  }

  return getTafsirOfflineStats(sourceId);
}

export async function deleteTafsirOfflineData(sourceId: string): Promise<void> {
  if (sourceId === 'bn-tafhim') return;
  await deleteOfflineKeysByPrefix('tafsir_surahs', `${sourceId}:`);
  for (const k of Array.from(memorySurahCache.keys())) {
    if (k.startsWith(`${sourceId}:`)) memorySurahCache.delete(k);
  }
  for (const k of Array.from(memoryEntryCache.keys())) {
    if (k.startsWith(`${sourceId}:`)) memoryEntryCache.delete(k);
  }
  removeSourceBytesMeta(sourceId);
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

  const key = ayahCacheKey(sourceId, surahNumber, ayahNumber);
  const memHit = memoryEntryCache.get(key);
  if (memHit) return memHit;

  const sKey = surahStoreKey(sourceId, surahNumber);

  // 1. Check RAM or IndexedDB full-surah store FIRST (instant offline hit!)
  let surahRec = memorySurahCache.get(sKey) ?? null;
  if (!surahRec) {
    surahRec = await getOfflineValue<StoredTafsirSurahRecord>('tafsir_surahs', sKey);
    if (surahRec) memorySurahCache.set(sKey, surahRec);
  }
  if (surahRec && surahRec.ayahs && surahRec.ayahs[ayahNumber] !== undefined) {
    const rawFromSurah = surahRec.ayahs[ayahNumber] ?? '';
    const html = plainTextToSafeParagraphHtml(rawFromSurah);
    const plainText = stripHtmlToPlainText(rawFromSurah);
    const cachedRange = surahRec.ranges?.[ayahNumber];
    if (plainText.length > 0) {
      const entry: TafsirEntryResult = {
        sourceId: meta.id,
        lang: meta.lang,
        surahNumber,
        ayahNumber,
        startAyah: cachedRange?.start ?? ayahNumber,
        endAyah: cachedRange?.end ?? ayahNumber,
        verseRangeLabel: cachedRange?.label ?? `${surahNumber}:${ayahNumber}`,
        html,
        plainText,
        bookName: meta.name,
        author: meta.author,
        provider: meta.provider,
        status: 'ok',
        fromOffline: true,
      };
      memoryEntryCache.set(key, entry);
      return entry;
    }
  }

  // 2. Check legacy localStorage ayah cache (for backwards compatibility)
  const localHit = readLegacyLocalEntry(key);
  if (localHit) {
    memoryEntryCache.set(key, localHit);
    return localHit;
  }

  const existing = inflightAyahRequests.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<TafsirEntryResult> => {
    // 3. For QuranMazid-proxied sources, fetch the single ayah IMMEDIATELY (~200ms),
    //    cache it into IndexedDB, and prefetch the rest of the surah in background!
    if (meta.sourceType === 'quranmazid' && meta.quranMazidSlug) {
      let rawText = '';
      try {
        const res = await fetch(
          `/api/tafsir/quranmazid/ayah?slug=${encodeURIComponent(
            meta.quranMazidSlug
          )}&surah=${surahNumber}&ayah=${ayahNumber}`,
          { signal: AbortSignal.timeout(15000) }
        );
        if (res.ok) {
          const json = (await res.json()) as { text?: string };
          rawText = String(json.text ?? '').trim();
        }
      } catch {
        // fall through to spa5k/quran.com backup if configured
      }

      if (rawText) {
        const html = plainTextToSafeParagraphHtml(rawText);
        const plainText = stripHtmlToPlainText(rawText);
        const entry: TafsirEntryResult = {
          sourceId: meta.id,
          lang: meta.lang,
          surahNumber,
          ayahNumber,
          verseRangeLabel: `${surahNumber}:${ayahNumber}`,
          html,
          plainText,
          bookName: meta.name,
          author: meta.author,
          provider: meta.provider,
          status: plainText.length > 0 ? 'ok' : 'unavailable',
          fromOffline: false,
        };
        if (entry.status === 'ok') {
          memoryEntryCache.set(key, entry);
          const curRec =
            (await getOfflineValue<StoredTafsirSurahRecord>('tafsir_surahs', sKey)) || {
              sourceId,
              surahNumber,
              ayahs: {},
              bytes: 0,
              updatedAt: Date.now(),
            };
          curRec.ayahs[ayahNumber] = rawText;
          curRec.bytes = Math.max(curRec.bytes, JSON.stringify(curRec.ayahs).length);
          curRec.updatedAt = Date.now();
          memorySurahCache.set(sKey, curRec);
          void setOfflineValue('tafsir_surahs', sKey, curRec);
          recordSurahBytes(sourceId, surahNumber, curRec.bytes);
          return entry;
        }
      }
    }

    // 4. Whole-surah fast CDN download (spa5k or equran.id — caches ALL ayahs of the surah in IndexedDB!)
    if (meta.sourceType === 'spa5k' || meta.sourceType === 'equran-id' || meta.spa5kSlug) {
      const downloadedSurah = await fetchAndCacheTafsirSurah(sourceId, surahNumber);
      if (downloadedSurah && downloadedSurah.ayahs) {
        const rawFromSurah = downloadedSurah.ayahs[ayahNumber] ?? '';
        const html = plainTextToSafeParagraphHtml(rawFromSurah);
        const plainText = stripHtmlToPlainText(rawFromSurah);
        const entry: TafsirEntryResult = {
          sourceId: meta.id,
          lang: meta.lang,
          surahNumber,
          ayahNumber,
          verseRangeLabel: `${surahNumber}:${ayahNumber}`,
          html,
          plainText,
          bookName: meta.name,
          author: meta.author,
          provider: meta.provider,
          status: plainText.length > 0 ? 'ok' : 'unavailable',
          fromOffline: false,
        };
        if (entry.status === 'ok') {
          memoryEntryCache.set(key, entry);
          return entry;
        }
      }
    }

    // 5. Fallback: Quran.com v4 API (supports multi-ayah groups via by_chapter when by_ayah is empty)
    let rawText = '';
    let rangeInfo: TafsirVerseRange = {
      start: ayahNumber,
      end: ayahNumber,
      label: `${surahNumber}:${ayahNumber}`,
    };

    if (meta.quranComId) {
      // First try by_ayah (fast single-request path when upstream populates text)
      try {
        const url = `https://api.quran.com/api/v4/tafsirs/${meta.quranComId}/by_ayah/${surahNumber}:${ayahNumber}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
        if (res.ok) {
          const json = (await res.json()) as {
            tafsir?: {
              text?: string;
              verses?: Record<string, unknown>;
            };
          };
          rawText = String(json.tafsir?.text ?? '').trim();
          rangeInfo = parseVerseRangeFromObject(json.tafsir?.verses, surahNumber, ayahNumber);
        }
      } catch {
        // fall through to full chapter loader
      }

      // If by_ayah returned empty (common for grouped multi-ayah tafsirs like Fathul Majid 381),
      // load the chapter payload once and map every group (start..end) cleanly into IndexedDB!
      if (!rawText) {
        const chapterData = await fetchQuranComChapterTafsir(meta.quranComId, surahNumber).catch(
          () => null
        );
        if (chapterData) {
          const prevRec = await getOfflineValue<StoredTafsirSurahRecord>('tafsir_surahs', sKey);
          const mergedRec: StoredTafsirSurahRecord = {
            sourceId,
            surahNumber,
            ayahs: { ...(prevRec?.ayahs || {}), ...chapterData.ayahs },
            ranges: { ...(prevRec?.ranges || {}), ...chapterData.ranges },
            bytes: Math.max(prevRec?.bytes || 0, chapterData.bytes),
            updatedAt: Date.now(),
          };
          memorySurahCache.set(sKey, mergedRec);
          void setOfflineValue('tafsir_surahs', sKey, mergedRec);
          recordSurahBytes(sourceId, surahNumber, mergedRec.bytes);

          rawText = (chapterData.ayahs[ayahNumber] ?? '').trim();
          if (chapterData.ranges[ayahNumber]) {
            rangeInfo = chapterData.ranges[ayahNumber];
          }
        }
      }
    } else if (!meta.spa5kSlug && !meta.equranId && !meta.quranMazidSlug) {
      throw new Error('Tafsir unavailable offline');
    }

    const html = plainTextToSafeParagraphHtml(rawText);
    const plainText = stripHtmlToPlainText(rawText);

    const entry: TafsirEntryResult = {
      sourceId: meta.id,
      lang: meta.lang,
      surahNumber,
      ayahNumber,
      startAyah: rangeInfo.start,
      endAyah: rangeInfo.end,
      verseRangeLabel: rangeInfo.label,
      html,
      plainText,
      bookName: meta.name,
      author: meta.author,
      provider: meta.provider,
      status: plainText.length > 0 ? 'ok' : 'unavailable',
      fromOffline: false,
    };

    if (entry.status === 'ok') {
      memoryEntryCache.set(key, entry);
      const curRec =
        memorySurahCache.get(sKey) ||
        (await getOfflineValue<StoredTafsirSurahRecord>('tafsir_surahs', sKey)) || {
          sourceId,
          surahNumber,
          ayahs: {},
          ranges: {},
          bytes: 0,
          updatedAt: Date.now(),
        };
      const startV = rangeInfo.start;
      const endV = rangeInfo.end;
      const nextRanges = { ...(curRec.ranges || {}) };
      for (let v = startV; v <= endV; v++) {
        if (!curRec.ayahs[v]) {
          curRec.ayahs[v] = rawText;
        }
        nextRanges[v] = rangeInfo;
      }
      curRec.ranges = nextRanges;
      curRec.bytes = Math.max(curRec.bytes, JSON.stringify(curRec.ayahs).length);
      curRec.updatedAt = Date.now();
      memorySurahCache.set(sKey, curRec);
      void setOfflineValue('tafsir_surahs', sKey, curRec);
      recordSurahBytes(sourceId, surahNumber, curRec.bytes);
    }
    return entry;
  })().finally(() => {
    inflightAyahRequests.delete(key);
  });

  inflightAyahRequests.set(key, promise);
  return promise;
}

export const TAFSIR_APPROX_SIZES: Record<string, number> = {
  // Arabic (Total 147.5 MB)
  'ar-baghawi': 8.5,
  'ar-qasim-daas': 5.6,
  'ar-ibn-kathir': 15.5,
  'ar-muyassar': 2.6,
  'ar-qurtubi': 21.4,
  'ar-saddi': 7.3,
  'ar-tabari': 36.1,
  'ar-tanweer': 30.6,
  'ar-wasit': 19.9,
  'ar-jalalayn': 4.5,

  // English (Total 42.3 MB)
  'en-ibn-kathir': 42.3,
  'en-maarif': 38.5,
  'en-tazkirul': 14.2,
  'en-jalalayn': 9.8,

  // Indonesian (Total 31.0 MB)
  'id-kemenag': 10.8,
  'id-ibn-kathir': 20.2,

  // Russian (Total 12.3 MB)
  'ru-as-saadi': 12.3,

  // Urdu (Total 20.9 MB)
  'ur-ahsanul-bayaan': 6.3,
  'ur-ibn-kathir': 14.6,

  // Bengali
  'bn-tafhim': 16.0,
  'bn-ibn-kathir': 18.5,
  'bn-abu-bakr-zakaria': 14.2,
  'bn-ahsanul-bayaan': 11.8,
  'bn-fathul-majid': 12.5,
  'bn-at-tafsir-muassar': 9.4,
  'bn-be-kalamir-rahman': 8.8,
  'bn-taisirul-quran': 10.2,
  'bn-abu-bakar-zakaria-old': 13.5,
  'bn-ibn-kathir-full-old': 17.8,
};

export interface TafsirLanguageGroup {
  lang: TafsirLang;
  labelBn: string;
  labelEn: string;
  totalSizeMb: number;
  sources: TafsirSourceMeta[];
}

export function getTafsirsGroupedByLanguage(searchQuery = ''): TafsirLanguageGroup[] {
  const q = searchQuery.trim().toLowerCase();
  const groups: Record<TafsirLang, TafsirSourceMeta[]> = {} as Record<TafsirLang, TafsirSourceMeta[]>;

  for (const src of VERIFIED_TAFSIR_SOURCES) {
    if (q) {
      const match =
        src.name.toLowerCase().includes(q) ||
        src.shortName.toLowerCase().includes(q) ||
        src.author.toLowerCase().includes(q) ||
        TAFSIR_LANG_META[src.lang]?.labelBn.toLowerCase().includes(q) ||
        TAFSIR_LANG_META[src.lang]?.labelEn.toLowerCase().includes(q);
      if (!match) continue;
    }
    if (!groups[src.lang]) groups[src.lang] = [];
    groups[src.lang].push(src);
  }

  // Exact screenshot order for ready-to-download groups: ar, en, id, ru, ur, bn
  const langOrder: TafsirLang[] = ['ar', 'en', 'id', 'ru', 'ur', 'bn'];
  const result: TafsirLanguageGroup[] = [];

  for (const l of langOrder) {
    if (!groups[l] || groups[l].length === 0) continue;
    const meta = TAFSIR_LANG_META[l];
    const total = groups[l].reduce((acc, curr) => acc + (TAFSIR_APPROX_SIZES[curr.id] || 8.0), 0);
    result.push({
      lang: l,
      labelBn: meta.labelBn,
      labelEn: meta.labelEn,
      totalSizeMb: Number(total.toFixed(2)),
      sources: groups[l],
    });
  }

  return result;
}
