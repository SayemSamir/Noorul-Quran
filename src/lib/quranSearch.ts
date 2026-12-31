// Full-Quran Search Engine across all 114 Surahs & 6,236 Ayahs.
// Uses bundled offline Tafhimul Quran (all 6,236 Arabic + Bangla verses),
// IndexedDB cached Surahs / downloaded translations (including English),
// and optional online AlQuran.cloud search when English text is queried offline-uncached.

import type { AyahItem, SurahSummary } from '../types';
import { getAllOfflineEntries } from './offlineStore';
import { getSurahBnName, toBnDigits } from './quranMeta';
import {
  cleanTranslationSegment,
  getVerseBanglaPlain,
  loadTafhimDataset,
  normalizeForSearch,
} from './tafhimData';

export type SearchLangScope = 'all' | 'bn' | 'en' | 'ar';

export interface QuranSearchHit {
  surahNumber: number;
  ayahNumber: number;
  surahNameBn: string;
  surahNameEn: string;
  surahNameAr: string;
  arabic: string;
  bangla: string;
  english: string;
  matchedField: 'ref' | 'arabic' | 'bangla' | 'english';
  source: 'offline' | 'online';
  score: number;
}

export interface QuranSearchResponse {
  hits: QuranSearchHit[];
  totalMatches: number;
  offlineSurahsCached: number;
  usedOnlineFallback: boolean;
  englishCoverageLimited: boolean;
}

interface IndexedVerse {
  surahNumber: number;
  ayahNumber: number;
  arabic: string;
  arabicNorm: string;
  bangla: string;
  banglaLower: string;
  english: string;
  englishLower: string;
}

const BN_TO_ASCII: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

export function normalizeDigitsToAscii(input: string): string {
  return String(input || '').replace(/[০-৯٠-٩]/g, (ch) => BN_TO_ASCII[ch] ?? ch);
}

let cachedIndex: IndexedVerse[] | null = null;
let cachedSurahCount = 0;
let indexPromise: Promise<{ list: IndexedVerse[]; cachedSurahs: number }> | null = null;

/**
 * Invalidates the in-memory cached English/translation enrichment when new Surahs are downloaded.
 */
export function invalidateSearchIndexCache(): void {
  cachedIndex = null;
  indexPromise = null;
}

function buildVerseKey(surah: number, ayah: number): string {
  return `${surah}:${ayah}`;
}

async function getSearchIndex(): Promise<{ list: IndexedVerse[]; cachedSurahs: number }> {
  if (cachedIndex) return { list: cachedIndex, cachedSurahs: cachedSurahCount };
  if (indexPromise) return indexPromise;

  indexPromise = (async () => {
    const [dataset, offlineQuranEntries] = await Promise.all([
      loadTafhimDataset(),
      getAllOfflineEntries<unknown>('quran_surahs').catch(() => []),
    ]);

    // Map cached English & extra Bangla translations keyed by `${surah}:${ayah}`
    const extraEnMap = new Map<string, string>();
    const extraBnMap = new Map<string, string>();
    let cachedSurahs = 0;

    for (const entry of offlineQuranEntries) {
      if (entry.key.startsWith('surah:')) {
        const sNum = Number(entry.key.slice('surah:'.length));
        if (!Number.isFinite(sNum) || sNum < 1 || sNum > 114) continue;
        const ayahs = Array.isArray(entry.value) ? (entry.value as AyahItem[]) : [];
        if (ayahs.length > 0) cachedSurahs += 1;
        for (const a of ayahs) {
          const k = buildVerseKey(sNum, a.numberInSurah);
          if (a.english) extraEnMap.set(k, a.english);
          if (a.bangla && !extraBnMap.has(k)) extraBnMap.set(k, a.bangla);
        }
      } else if (entry.key.startsWith('tr:en.')) {
        const parts = entry.key.split(':');
        const sNum = Number(parts[2]);
        if (!Number.isFinite(sNum) || sNum < 1 || sNum > 114) continue;
        const mapObj = entry.value as Record<string, string> | null;
        if (mapObj && typeof mapObj === 'object') {
          for (const [aNum, txt] of Object.entries(mapObj)) {
            const k = buildVerseKey(sNum, Number(aNum));
            if (txt && !extraEnMap.has(k)) extraEnMap.set(k, txt);
          }
        }
      }
    }

    const list: IndexedVerse[] = [];

    // Surah 1 Ayah 1 in Al-Quran.cloud / QuranReader corresponds to Bismillah
    const bismArabic = dataset.bism?.[0] || 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
    const bismBn = cleanTranslationSegment(dataset.bism?.[1] || '');
    const k11 = buildVerseKey(1, 1);
    const bismEn = extraEnMap.get(k11) || 'In the name of Allah, the Entirely Merciful, the Especially Merciful.';
    list.push({
      surahNumber: 1,
      ayahNumber: 1,
      arabic: bismArabic,
      arabicNorm: normalizeForSearch(bismArabic),
      bangla: bismBn,
      banglaLower: bismBn.toLowerCase(),
      english: bismEn,
      englishLower: bismEn.toLowerCase(),
    });

    // Surah 1 Verses 1..5 -> Ayahs 2..6; Surah 1 Verses 6+7 -> Ayah 7 (matching QuranReader & AlQuran.cloud)
    const ch1 = dataset.verses.filter((v) => v.c === 1);
    for (const v of ch1) {
      if (v.n >= 1 && v.n <= 5) {
        const ayahNum = v.n + 1;
        const key = buildVerseKey(1, ayahNum);
        const bn = getVerseBanglaPlain(dataset, v.i) || extraBnMap.get(key) || '';
        const en = extraEnMap.get(key) || '';
        list.push({
          surahNumber: 1,
          ayahNumber: ayahNum,
          arabic: v.t,
          arabicNorm: normalizeForSearch(v.t),
          bangla: bn,
          banglaLower: bn.toLowerCase(),
          english: en,
          englishLower: en.toLowerCase(),
        });
      }
    }
    const v6 = ch1.find((v) => v.n === 6);
    const v7 = ch1.find((v) => v.n === 7);
    if (v6 || v7) {
      const k17 = buildVerseKey(1, 7);
      const ar17 = [v6?.t, v7?.t].filter(Boolean).join(' ');
      const bn17 =
        [v6 ? getVerseBanglaPlain(dataset, v6.i) : '', v7 ? getVerseBanglaPlain(dataset, v7.i) : '']
          .filter(Boolean)
          .join(' ') ||
        extraBnMap.get(k17) ||
        '';
      const en17 = extraEnMap.get(k17) || '';
      list.push({
        surahNumber: 1,
        ayahNumber: 7,
        arabic: ar17,
        arabicNorm: normalizeForSearch(ar17),
        bangla: bn17,
        banglaLower: bn17.toLowerCase(),
        english: en17,
        englishLower: en17.toLowerCase(),
      });
    }

    // Surahs 2..114 map directly 1:1
    for (const v of dataset.verses) {
      if (v.c === 1) continue;
      const key = buildVerseKey(v.c, v.n);
      const bn = getVerseBanglaPlain(dataset, v.i) || extraBnMap.get(key) || '';
      const en = extraEnMap.get(key) || '';
      list.push({
        surahNumber: v.c,
        ayahNumber: v.n,
        arabic: v.t,
        arabicNorm: normalizeForSearch(v.t),
        bangla: bn,
        banglaLower: bn.toLowerCase(),
        english: en,
        englishLower: en.toLowerCase(),
      });
    }

    cachedIndex = list;
    cachedSurahCount = cachedSurahs;
    return { list, cachedSurahs };
  })().catch((err) => {
    indexPromise = null;
    throw err;
  });

  return indexPromise;
}

function detectLanguageHint(q: string): 'ar' | 'bn' | 'en' {
  if (/[\u0600-\u06FF]/.test(q)) return 'ar';
  if (/[\u0980-\u09FF]/.test(q)) return 'bn';
  return 'en';
}

function parseReferenceQuery(
  rawQuery: string,
  surahs: SurahSummary[]
): { surah: number; ayah: number } | null {
  const ascii = normalizeDigitsToAscii(rawQuery).trim();
  const colonMatch = ascii.match(/^(\d{1,3})\s*[:\-/\s]\s*(\d{1,3})$/);
  if (colonMatch) {
    const s = Number(colonMatch[1]);
    const a = Number(colonMatch[2]);
    const meta = surahs.find((x) => x.number === s);
    if (meta && a >= 1 && a <= meta.numberOfAyahs) {
      return { surah: s, ayah: a };
    }
  }
  const singleNum = ascii.match(/^(\d{1,3})$/);
  if (singleNum) {
    const s = Number(singleNum[1]);
    if (s >= 1 && s <= 114) {
      return { surah: s, ayah: 1 };
    }
  }
  return null;
}

export async function searchFullQuran(params: {
  query: string;
  surahs: SurahSummary[];
  scope?: SearchLangScope;
  limit?: number;
  allowOnlineFallback?: boolean;
  signal?: AbortSignal;
}): Promise<QuranSearchResponse> {
  const raw = params.query.trim();
  const limit = params.limit ?? 60;
  const scope = params.scope ?? 'all';

  if (raw.length < 2 && !/^\d+$/.test(normalizeDigitsToAscii(raw))) {
    return {
      hits: [],
      totalMatches: 0,
      offlineSurahsCached: cachedSurahCount,
      usedOnlineFallback: false,
      englishCoverageLimited: false,
    };
  }

  const surahMap = new Map<number, SurahSummary>();
  for (const s of params.surahs) surahMap.set(s.number, s);

  const { list, cachedSurahs } = await getSearchIndex();
  const hits: QuranSearchHit[] = [];
  const seenKeys = new Set<string>();

  const makeMeta = (surahNum: number) => {
    const s = surahMap.get(surahNum);
    return {
      surahNameBn: getSurahBnName(surahNum, s?.englishName),
      surahNameEn: s?.englishName || `Surah ${surahNum}`,
      surahNameAr: s?.name || '',
    };
  };

  // 1) Exact reference lookup (e.g. 2:255 or ২:২৫৫)
  const ref = parseReferenceQuery(raw, params.surahs);
  if (ref) {
    const target = list.find((v) => v.surahNumber === ref.surah && v.ayahNumber === ref.ayah);
    if (target) {
      const m = makeMeta(target.surahNumber);
      seenKeys.add(buildVerseKey(target.surahNumber, target.ayahNumber));
      hits.push({
        surahNumber: target.surahNumber,
        ayahNumber: target.ayahNumber,
        ...m,
        arabic: target.arabic,
        bangla: target.bangla,
        english: target.english,
        matchedField: 'ref',
        source: 'offline',
        score: 1000,
      });
    }
  }

  const qLower = raw.toLowerCase();
  const qArNorm = normalizeForSearch(raw);
  const tokens = qLower.split(/\s+/).filter((t) => t.length >= 2);
  const arTokens = qArNorm.split(/\s+/).filter((t) => t.length >= 2);
  const hint = detectLanguageHint(raw);

  // 2) Full 6,236-verse offline index scan
  let totalMatches = hits.length;
  const offlineCandidates: QuranSearchHit[] = [];

  for (const v of list) {
    const k = buildVerseKey(v.surahNumber, v.ayahNumber);
    if (seenKeys.has(k)) continue;

    let score = 0;
    let matchedField: QuranSearchHit['matchedField'] | null = null;

    if ((scope === 'all' || scope === 'ar') && qArNorm.length >= 2) {
      if (v.arabicNorm.includes(qArNorm)) {
        score = Math.max(score, 300);
        matchedField = 'arabic';
      } else if (arTokens.length > 1 && arTokens.every((t) => v.arabicNorm.includes(t))) {
        score = Math.max(score, 200);
        matchedField = 'arabic';
      }
    }

    if ((scope === 'all' || scope === 'bn') && qLower.length >= 2) {
      if (v.banglaLower.includes(qLower)) {
        score = Math.max(score, 320);
        matchedField = 'bangla';
      } else if (tokens.length > 1 && tokens.every((t) => v.banglaLower.includes(t))) {
        score = Math.max(score, 210);
        matchedField = 'bangla';
      }
    }

    if ((scope === 'all' || scope === 'en') && qLower.length >= 2 && v.englishLower) {
      if (v.englishLower.includes(qLower)) {
        score = Math.max(score, 310);
        matchedField = 'english';
      } else if (tokens.length > 1 && tokens.every((t) => v.englishLower.includes(t))) {
        score = Math.max(score, 205);
        matchedField = 'english';
      }
    }

    if (matchedField && score > 0) {
      totalMatches += 1;
      seenKeys.add(k);
      const m = makeMeta(v.surahNumber);
      offlineCandidates.push({
        surahNumber: v.surahNumber,
        ayahNumber: v.ayahNumber,
        ...m,
        arabic: v.arabic,
        bangla: v.bangla,
        english: v.english,
        matchedField,
        source: 'offline',
        score,
      });
    }
  }

  offlineCandidates.sort((a, b) => b.score - a.score || a.surahNumber - b.surahNumber || a.ayahNumber - b.ayahNumber);
  hits.push(...offlineCandidates.slice(0, Math.max(0, limit - hits.length)));

  // 3) Online English search fallback if English text is searched and not all 114 surahs are cached locally
  let usedOnlineFallback = false;
  const shouldTryEnglishOnline =
    (scope === 'all' || scope === 'en') &&
    hint === 'en' &&
    raw.length >= 3 &&
    !ref &&
    cachedSurahs < 114 &&
    params.allowOnlineFallback !== false &&
    typeof navigator !== 'undefined' &&
    navigator.onLine;

  if (shouldTryEnglishOnline) {
    try {
      const res = await fetch(
        `https://api.alquran.cloud/v1/search/${encodeURIComponent(raw)}/all/en.sahih`,
        { signal: params.signal }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          data?: {
            count?: number;
            matches?: Array<{
              numberInSurah: number;
              text: string;
              surah?: { number: number; name: string; englishName: string };
            }>;
          };
        };
        const matches = json.data?.matches ?? [];
        usedOnlineFallback = true;
        for (const m of matches) {
          const sNum = m.surah?.number;
          const aNum = m.numberInSurah;
          if (!sNum || !aNum) continue;
          const k = buildVerseKey(sNum, aNum);
          if (seenKeys.has(k)) continue;
          seenKeys.add(k);
          totalMatches += 1;
          if (hits.length >= limit) continue;
          const localVerse = list.find((v) => v.surahNumber === sNum && v.ayahNumber === aNum);
          const meta = makeMeta(sNum);
          hits.push({
            surahNumber: sNum,
            ayahNumber: aNum,
            ...meta,
            arabic: localVerse?.arabic || '',
            bangla: localVerse?.bangla || '',
            english: m.text,
            matchedField: 'english',
            source: 'online',
            score: 280,
          });
        }
      }
    } catch {
      // keep offline results if online search fails or aborts
    }
  }

  const englishCoverageLimited =
    (scope === 'en' || (scope === 'all' && hint === 'en')) &&
    cachedSurahs < 114 &&
    !usedOnlineFallback;

  return {
    hits,
    totalMatches,
    offlineSurahsCached: cachedSurahs,
    usedOnlineFallback,
    englishCoverageLimited,
  };
}

export function formatVerseRef(surah: number, ayah: number, bn: boolean): string {
  return bn ? `${toBnDigits(surah)}:${toBnDigits(ayah)}` : `${surah}:${ayah}`;
}
