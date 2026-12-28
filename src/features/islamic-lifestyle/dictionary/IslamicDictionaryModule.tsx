import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Copy,
  Globe2,
  Languages,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { SurahSummary, UiLang } from '../../../types';
import { apiUrl, detectBackendAvailable, markBackendUnavailable } from '../../../lib/apiBase';
import { queryClientQuranRoots } from '../../../lib/clientMorphology';
import { fetchSurahList } from '../../../lib/quranApi';
import { loadTafhimDataset, toBnDigits, type TafhimChapter } from '../../../lib/tafhimData';
import { fetchSurahWbw, type WbwSurahData, type WbwWord } from '../../../lib/wordByWordApi';
import { WordDetailModal } from '../../../components/WordDetailModal';
import { numLocal, speakArabic } from '../shared/formatters';
import {
  idbGet,
  idbSet,
  KEY_DICTIONARY_FAVS,
  KEY_DICTIONARY_QURAN_FAVS,
  lsGet,
  lsSet,
  updateSyncMeta,
} from '../shared/storage';

interface IslamicDictionaryModuleProps {
  uiLang: UiLang;
  dark: boolean;
}

interface DictCategory {
  id: string;
  bn: string;
  en: string;
}

interface DictWord {
  id: string;
  category: 'quranic' | 'aqeedah' | 'fiqh' | 'hadith-tajweed' | 'akhlaq';
  arabic: string;
  root: string;
  pronBn: string;
  pronEn: string;
  bn: string;
  en: string;
  noteBn: string;
  ref: string;
}

interface DictDataset {
  categories: DictCategory[];
  words: DictWord[];
}

interface SavedQuranWord {
  key: string; // `${surah}:${ayah}:${position}`
  surah: number;
  surahLabel: string;
  ayah: number;
  position: number;
  arabic: string;
  transliteration: string;
  meaningBn: string;
  meaningEn: string;
  root?: string;
  lemma?: string;
  pos?: string;
  audioUrl: string | null;
}

interface UniqueSurahWord {
  key: string;
  arabic: string;
  transliteration: string;
  meaningBn: string;
  meaningEn: string;
  root?: string;
  lemma?: string;
  pos?: string;
  audioUrl: string | null;
  count: number;
  firstAyah: number;
  firstPosition: number;
  ayahList: number[];
}

interface GlobalRootItem {
  root: string;
  count: number;
  surahCount: number;
  lemmas: string[];
  posTags: string[];
  samples: Array<{ surah: number; ayah: number; word: number }>;
}

interface GlobalRootsResponse {
  totalSurahs: number;
  totalRoots: number;
  totalLemmas: number;
  totalOccurrences: number;
  items: GlobalRootItem[];
}

const POPULAR_ROOTS = [
  { root: 'رحم', labelBn: 'র-হ-ম (দয়া)' },
  { root: 'علم', labelBn: 'আ-ল-ম (জ্ঞান)' },
  { root: 'حمد', labelBn: 'হ-ম-দ (প্রশংসা)' },
  { root: 'ربب', labelBn: 'র-ব-ব (প্রতিপালন)' },
  { root: 'صبر', labelBn: 'স-ব-র (ধৈর্য)' },
  { root: 'ذكر', labelBn: 'য-ক-র (স্মরণ)' },
  { root: 'شكر', labelBn: 'শ-ক-র (কৃতজ্ঞতা)' },
  { root: 'غفر', labelBn: 'গ-ফ-র (ক্ষমা)' },
  { root: 'هدي', labelBn: 'হ-দ-য় (হেদায়েত)' },
  { root: 'نور', labelBn: 'ন-ও-র (আলো)' },
  { root: 'قلب', labelBn: 'ক-ল-ব (অন্তর)' },
  { root: 'أمن', labelBn: 'আ-ম-ন (ঈমান)' },
];

function stripArabicMarks(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

export function IslamicDictionaryModule({ uiLang, dark }: IslamicDictionaryModuleProps) {
  const bn = uiLang === 'bn';
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);

  const [mainTab, setMainTab] = useState<'quran-all' | 'roots' | 'terms'>('quran-all');

  // Shared 114 Surah metadata
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [chaptersBn, setChaptersBn] = useState<Record<number, TafhimChapter>>({});

  // Tab 1: All Quran Words (Surah 1..114)
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [surahSubView, setSurahSubView] = useState<'unique' | 'ayah'>('unique');
  const [wbwData, setWbwData] = useState<WbwSurahData | null>(null);
  const [wbwLoading, setWbwLoading] = useState(false);
  const [wbwError, setWbwError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [wbwQuery, setWbwQuery] = useState('');
  const [visibleUniqueLimit, setVisibleUniqueLimit] = useState(60);
  const [visibleAyahLimit, setVisibleAyahLimit] = useState(25);
  const [modalState, setModalState] = useState<{ ayah: number; wordIdx: number } | null>(null);

  // Tab 2: Global 114-Surah Root Search
  const [rootQuery, setRootQuery] = useState('');
  const [rootLoading, setRootLoading] = useState(false);
  const [rootsData, setRootsData] = useState<GlobalRootsResponse | null>(null);

  // Tab 3: Curated Islamic Terms + Favorites
  const [termsData, setTermsData] = useState<DictDataset | null>(null);
  const [termsLoading, setTermsLoading] = useState(true);
  const [termCategory, setTermCategory] = useState('all');
  const [termQuery, setTermQuery] = useState('');
  const [favOnly, setFavOnly] = useState(false);

  // Persistent Favorites
  const [favTerms, setFavTerms] = useState<string[]>(() => lsGet<string[]>(KEY_DICTIONARY_FAVS, []));
  const [favQuranWords, setFavQuranWords] = useState<SavedQuranWord[]>(() =>
    lsGet<SavedQuranWord[]>(KEY_DICTIONARY_QURAN_FAVS, [])
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    lsSet(KEY_DICTIONARY_FAVS, favTerms);
  }, [favTerms]);

  useEffect(() => {
    lsSet(KEY_DICTIONARY_QURAN_FAVS, favQuranWords);
  }, [favQuranWords]);

  // Load 114 Surahs (Bangla names offline from Tafhim + Surah list cached in IndexedDB)
  useEffect(() => {
    let active = true;
    loadTafhimDataset()
      .then((d) => {
        if (!active) return;
        const map: Record<number, TafhimChapter> = {};
        for (const ch of d.chapters) map[ch.i] = ch;
        setChaptersBn(map);
      })
      .catch(() => {});

    (async () => {
      const cached = await idbGet<SurahSummary[]>('dict_surah_list_v1');
      if (cached?.length && active) setSurahs(cached);
      try {
        const list = await fetchSurahList();
        await idbSet('dict_surah_list_v1', list);
        if (active) setSurahs(list);
      } catch {
        // use offline tafhim chapters fallback if needed
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Load Curated Islamic Terms JSON
  useEffect(() => {
    let active = true;
    (async () => {
      const cached = await idbGet<DictDataset>('islamic_dictionary_v1');
      if (cached && active) {
        setTermsData(cached);
        setTermsLoading(false);
      }
      try {
        const res = await fetch('/data/islamic-lifestyle/dictionary/words.json');
        if (!res.ok) throw new Error('HTTP');
        const json = (await res.json()) as DictDataset;
        await idbSet('islamic_dictionary_v1', json);
        updateSyncMeta({ dictionaryLastSync: new Date().toISOString() });
        if (active) setTermsData(json);
      } catch {
        // cached
      } finally {
        if (active) setTermsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load selected Surah Word-by-Word data (cached in IndexedDB for offline reuse)
  useEffect(() => {
    let active = true;
    setWbwError(null);
    setVisibleUniqueLimit(60);
    setVisibleAyahLimit(25);

    (async () => {
      const cacheKey = `quran_wbw_s_${selectedSurah}_v1`;
      const cached = await idbGet<WbwSurahData>(cacheKey);
      if (cached && active) {
        setWbwData(cached);
        setWbwLoading(false);
        return;
      }
      if (active) {
        setWbwLoading(true);
        setWbwData(null);
      }
      try {
        const data = await fetchSurahWbw(selectedSurah);
        await idbSet(cacheKey, data);
        updateSyncMeta({ dictionaryLastSync: new Date().toISOString() });
        if (active) setWbwData(data);
      } catch {
        if (active) {
          setWbwError(
            bn
              ? 'সূরার শব্দার্থ লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।'
              : 'Could not load Surah words. Please check your connection and try again.'
          );
        }
      } finally {
        if (active) setWbwLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [selectedSurah, bn, retryTick]);

  // Fetch Global Roots when Root tab active or query changes
  useEffect(() => {
    if (mainTab !== 'roots') return;
    let active = true;
    const timer = setTimeout(async () => {
      setRootLoading(true);
      try {
        let json: GlobalRootsResponse | null = null;
        const hasBackend = await detectBackendAvailable();
        if (hasBackend) {
          try {
            const url = apiUrl(`/api/quran/dictionary/roots?q=${encodeURIComponent(rootQuery.trim())}&limit=45`);
            const res = await fetch(url);
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (res.ok && ct.includes('application/json')) {
              json = (await res.json()) as GlobalRootsResponse;
            } else if (ct.includes('text/html')) {
              markBackendUnavailable();
            }
          } catch {
            json = null;
          }
        }
        if (!json) {
          json = await queryClientQuranRoots(rootQuery.trim(), 45);
        }
        if (active) setRootsData(json);
      } catch {
        // ignore transient error
      } finally {
        if (active) setRootLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [mainTab, rootQuery]);

  const surahOptions = useMemo(() => {
    if (surahs.length > 0) {
      return surahs.map((s) => ({
        number: s.number,
        bnName: chaptersBn[s.number]?.n || s.englishName,
        enName: s.englishName,
        arName: s.name,
        ayahsCount: s.numberOfAyahs,
      }));
    }
    const chEntries = Object.values(chaptersBn).sort((a, b) => a.i - b.i);
    if (chEntries.length > 0) {
      return chEntries.map((c) => ({
        number: c.i,
        bnName: c.n,
        enName: c.n,
        arName: '',
        ayahsCount: 0,
      }));
    }
    return Array.from({ length: 114 }, (_, idx) => ({
      number: idx + 1,
      bnName: `সূরা ${toBnDigits(idx + 1)}`,
      enName: `Surah ${idx + 1}`,
      arName: '',
      ayahsCount: 0,
    }));
  }, [surahs, chaptersBn]);

  const currentSurahMeta = useMemo(
    () =>
      surahOptions.find((s) => s.number === selectedSurah) ?? {
        number: selectedSurah,
        bnName: `সূরা ${toBnDigits(selectedSurah)}`,
        enName: `Surah ${selectedSurah}`,
        arName: '',
        ayahsCount: 0,
      },
    [surahOptions, selectedSurah]
  );

  const playQuranWordAudio = useCallback((word: Pick<WbwWord, 'audioUrl' | 'arabic'>) => {
    const audioEl = wordAudioRef.current;
    if (word.audioUrl && audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
      audioEl.src = word.audioUrl;
      audioEl.play().catch(() => {
        speakArabic(word.arabic);
      });
      return;
    }
    speakArabic(word.arabic);
  }, []);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore
    }
  };

  const toggleFavQuranWord = (item: SavedQuranWord) => {
    setFavQuranWords((prev) =>
      prev.some((x) => x.key === item.key)
        ? prev.filter((x) => x.key !== item.key)
        : [item, ...prev]
    );
  };

  const isQuranWordFav = (key: string) => favQuranWords.some((x) => x.key === key);

  // Deduplicated vocabulary list for selected Surah
  const uniqueWords = useMemo<UniqueSurahWord[]>(() => {
    if (!wbwData?.verses) return [];
    const map = new Map<string, UniqueSurahWord>();
    const ayahEntries = Object.entries(wbwData.verses)
      .map(([k, v]) => [Number(k), v] as const)
      .sort((a, b) => a[0] - b[0]);

    for (const [ayahNo, list] of ayahEntries) {
      for (const w of list) {
        const norm = stripArabicMarks(w.arabic);
        const dedupKey = `${norm}::${w.meaningBn || w.meaningEn}`;
        const existing = map.get(dedupKey);
        if (existing) {
          existing.count += 1;
          if (!existing.ayahList.includes(ayahNo)) existing.ayahList.push(ayahNo);
          if (!existing.root && w.root) existing.root = w.root;
          if (!existing.lemma && w.lemma) existing.lemma = w.lemma;
        } else {
          map.set(dedupKey, {
            key: `${selectedSurah}:${ayahNo}:${w.position}`,
            arabic: w.arabic,
            transliteration: w.transliteration,
            meaningBn: w.meaningBn,
            meaningEn: w.meaningEn,
            root: w.root,
            lemma: w.lemma,
            pos: w.pos,
            audioUrl: w.audioUrl,
            count: 1,
            firstAyah: ayahNo,
            firstPosition: w.position,
            ayahList: [ayahNo],
          });
        }
      }
    }
    return Array.from(map.values());
  }, [wbwData, selectedSurah]);

  const totalTokensInSurah = useMemo(() => {
    if (!wbwData?.verses) return 0;
    return Object.values(wbwData.verses).reduce((acc, list) => acc + list.length, 0);
  }, [wbwData]);

  const filteredUniqueWords = useMemo(() => {
    const q = wbwQuery.trim().toLowerCase();
    const qNorm = stripArabicMarks(wbwQuery);
    if (!q) return uniqueWords;
    return uniqueWords.filter(
      (w) =>
        w.arabic.includes(wbwQuery.trim()) ||
        (qNorm && stripArabicMarks(w.arabic).includes(qNorm)) ||
        (w.root && stripArabicMarks(w.root).includes(qNorm)) ||
        w.meaningBn.toLowerCase().includes(q) ||
        w.meaningEn.toLowerCase().includes(q) ||
        w.transliteration.toLowerCase().includes(q) ||
        w.ayahList.some((a) => String(a) === q || toBnDigits(a) === q)
    );
  }, [uniqueWords, wbwQuery]);

  const filteredAyahEntries = useMemo(() => {
    if (!wbwData?.verses) return [];
    const q = wbwQuery.trim().toLowerCase();
    const qNorm = stripArabicMarks(wbwQuery);
    const entries = Object.entries(wbwData.verses)
      .map(([k, v]) => [Number(k), v] as const)
      .sort((a, b) => a[0] - b[0]);

    if (!q) return entries;
    return entries.filter(([ayahNo, list]) => {
      if (String(ayahNo) === q || toBnDigits(ayahNo) === q) return true;
      return list.some(
        (w) =>
          w.arabic.includes(wbwQuery.trim()) ||
          (qNorm && stripArabicMarks(w.arabic).includes(qNorm)) ||
          (w.root && stripArabicMarks(w.root).includes(qNorm)) ||
          w.meaningBn.toLowerCase().includes(q) ||
          w.meaningEn.toLowerCase().includes(q) ||
          w.transliteration.toLowerCase().includes(q)
      );
    });
  }, [wbwData, wbwQuery]);

  // Curated Terms filter
  const categoryMap = useMemo(() => {
    const m: Record<string, DictCategory> = {};
    for (const c of termsData?.categories ?? []) m[c.id] = c;
    return m;
  }, [termsData]);

  const filteredTerms = useMemo(() => {
    const words = termsData?.words ?? [];
    const q = termQuery.trim().toLowerCase();
    return words.filter((w) => {
      if (termCategory !== 'all' && w.category !== termCategory) return false;
      if (favOnly && !favTerms.includes(w.id)) return false;
      if (!q) return true;
      return (
        w.arabic.includes(q) ||
        w.root.includes(q) ||
        w.pronBn.toLowerCase().includes(q) ||
        w.pronEn.toLowerCase().includes(q) ||
        w.bn.toLowerCase().includes(q) ||
        w.en.toLowerCase().includes(q) ||
        w.noteBn.toLowerCase().includes(q) ||
        w.ref.toLowerCase().includes(q)
      );
    });
  }, [termsData, termCategory, favOnly, favTerms, termQuery]);

  const handleJumpToSurahAyah = (surahNo: number, ayahNo?: number) => {
    setSelectedSurah(surahNo);
    setMainTab('quran-all');
    if (ayahNo) {
      setSurahSubView('ayah');
      setWbwQuery(String(ayahNo));
    } else {
      setWbwQuery('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const card = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  return (
    <div className="space-y-5 font-bengali">
      <audio ref={wordAudioRef} className="hidden" />

      {/* Primary Section Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl border border-[#d6b36a]/25 bg-black/5 dark:bg-black/25">
        <button
          type="button"
          onClick={() => setMainTab('quran-all')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition ${
            mainTab === 'quran-all'
              ? 'bg-[#101b17] text-[#f0d99a] shadow-sm'
              : 'opacity-75 hover:opacity-100'
          }`}
        >
          <Languages className="w-4 h-4" />
          {bn ? 'কুরআনের সকল শব্দ (১–১১৪ সূরা)' : 'All Quran Words (114 Surahs)'}
        </button>

        <button
          type="button"
          onClick={() => setMainTab('roots')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition ${
            mainTab === 'roots'
              ? 'bg-[#101b17] text-[#f0d99a] shadow-sm'
              : 'opacity-75 hover:opacity-100'
          }`}
        >
          <Globe2 className="w-4 h-4" />
          {bn ? 'সমগ্র কুরআন রুট সার্চ' : 'Global Root Search'}
        </button>

        <button
          type="button"
          onClick={() => setMainTab('terms')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition ${
            mainTab === 'terms'
              ? 'bg-[#101b17] text-[#f0d99a] shadow-sm'
              : 'opacity-75 hover:opacity-100'
          }`}
        >
          <BookOpenText className="w-4 h-4" />
          {bn ? 'ইসলামিক পরিভাষা ও প্রিয় শব্দ' : 'Islamic Terms & Favorites'} (
          {numLocal(favTerms.length + favQuranWords.length, uiLang)})
        </button>
      </div>

      {/* TAB 1: ALL QURAN WORDS (1-114 SURAHS) */}
      {mainTab === 'quran-all' && (
        <div className="space-y-4">
          {/* Surah Selector & Mode Controls */}
          <section className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${card}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#d6b36a]" />
                  {bn
                    ? `${numLocal(currentSurahMeta.number, uiLang)}. ${currentSurahMeta.bnName}`
                    : `${currentSurahMeta.number}. ${currentSurahMeta.enName}`}
                  {currentSurahMeta.arName && (
                    <span dir="rtl" lang="ar" className="font-arabic text-lg text-[#d6b36a] font-normal">
                      {currentSurahMeta.arName}
                    </span>
                  )}
                </h2>
                <p className="text-xs opacity-75 tabular-nums">
                  {wbwData
                    ? bn
                      ? `মোট ${numLocal(totalTokensInSurah, uiLang)}টি শব্দ · ${numLocal(uniqueWords.length, uiLang)}টি স্বতন্ত্র শব্দার্থ (অফলাইন ক্যাশড)`
                      : `${totalTokensInSurah} words · ${uniqueWords.length} unique meanings (cached offline)`
                    : bn
                    ? '১ থেকে ১১৪ সূরার প্রতিটি শব্দের বাংলা-ইংরেজি অর্থ, উচ্চারণ, মূল অক্ষর ও অডিও'
                    : 'Word-by-word Bangla/English meanings, roots, grammar & audio for all 114 Surahs'}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedSurah <= 1}
                  onClick={() => {
                    setWbwQuery('');
                    setSelectedSurah((s) => Math.max(1, s - 1));
                  }}
                  className="p-2 rounded-xl border border-current/15 disabled:opacity-35 hover:border-[#d6b36a] cursor-pointer"
                  aria-label={bn ? 'আগের সূরা' : 'Previous Surah'}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <select
                  value={selectedSurah}
                  onChange={(e) => {
                    setWbwQuery('');
                    setSelectedSurah(Number(e.target.value));
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold max-w-[230px] cursor-pointer ${
                    dark ? 'bg-[#061810] border-[#d6b36a]/30 text-white' : 'bg-white border-[#052e24]/20'
                  }`}
                >
                  {surahOptions.map((s) => (
                    <option key={s.number} value={s.number}>
                      {bn
                        ? `${toBnDigits(s.number)}. ${s.bnName}`
                        : `${s.number}. ${s.enName}`}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={selectedSurah >= 114}
                  onClick={() => {
                    setWbwQuery('');
                    setSelectedSurah((s) => Math.min(114, s + 1));
                  }}
                  className="p-2 rounded-xl border border-current/15 disabled:opacity-35 hover:border-[#d6b36a] cursor-pointer"
                  aria-label={bn ? 'পরের সূরা' : 'Next Surah'}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={wbwQuery}
                  onChange={(e) => setWbwQuery(e.target.value)}
                  placeholder={
                    bn
                      ? 'এই সূরার শব্দ, বাংলা/ইংরেজি অর্থ, রুট বা আয়াত নম্বর খুঁজুন...'
                      : 'Search word, Bangla/English meaning, root, or Ayah number...'
                  }
                  className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#d6b36a] ${
                    dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
                  }`}
                />
              </div>

              <div className="inline-flex p-1 rounded-xl border border-current/15 w-fit shrink-0">
                <button
                  type="button"
                  onClick={() => setSurahSubView('unique')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    surahSubView === 'unique'
                      ? 'bg-[#101b17] text-[#f0d99a]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {bn ? 'শব্দ তালিকা' : 'Vocabulary'}
                </button>
                <button
                  type="button"
                  onClick={() => setSurahSubView('ayah')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    surahSubView === 'ayah'
                      ? 'bg-[#101b17] text-[#f0d99a]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {bn ? 'আয়াতভিত্তিক' : 'Verse-by-Verse'}
                </button>
              </div>
            </div>
          </section>

          {wbwLoading && (
            <div className={`rounded-2xl border p-8 flex items-center justify-center gap-2 ${card}`}>
              <Loader2 className="w-5 h-5 animate-spin text-[#d6b36a]" />
              <span className="text-sm">
                {bn ? 'সূরার সকল শব্দ ও অর্থ লোড হচ্ছে...' : 'Loading Surah words...'}
              </span>
            </div>
          )}

          {wbwError && !wbwLoading && (
            <div className={`rounded-2xl border p-6 text-center space-y-3 ${card}`}>
              <p className="text-sm text-amber-500">{wbwError}</p>
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="px-4 py-2 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-bold cursor-pointer"
              >
                {bn ? 'পুনরায় চেষ্টা করুন' : 'Retry'}
              </button>
            </div>
          )}

          {/* Unique Vocabulary Cards */}
          {!wbwLoading && !wbwError && surahSubView === 'unique' && (
            <>
              {filteredUniqueWords.length === 0 ? (
                <div className={`rounded-2xl border p-8 text-center text-sm opacity-75 ${card}`}>
                  {bn ? 'কোনো শব্দ পাওয়া যায়নি।' : 'No matching words found.'}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredUniqueWords.slice(0, visibleUniqueLimit).map((w) => {
                      const favKey = `${selectedSurah}:${w.firstAyah}:${w.firstPosition}`;
                      const saved = isQuranWordFav(favKey);
                      return (
                        <article
                          key={w.key}
                          className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 transition hover:border-[#d6b36a]/50 ${card}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-[11px] opacity-70 tabular-nums">
                                {w.pos || (bn ? 'শব্দ' : 'Word')}
                                {w.root ? ` · ${bn ? 'মূল:' : 'Root:'} ${w.root}` : ''}
                                {` · ${numLocal(w.count, uiLang)} ${bn ? 'বার' : '×'}`}
                              </p>
                              <p dir="rtl" lang="ar" className="font-arabic text-3xl text-[#d6b36a] leading-[1.95]">
                                {w.arabic}
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => playQuranWordAudio(w)}
                                title={bn ? 'শুনুন' : 'Listen'}
                                className="p-2 rounded-xl bg-[#101b17] text-[#f0d99a] cursor-pointer"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(
                                    w.key,
                                    `${w.arabic} (${w.transliteration})\n${w.meaningBn} / ${w.meaningEn}${
                                      w.root ? `\nRoot: ${w.root}` : ''
                                    }\n— ${currentSurahMeta.bnName}`
                                  )
                                }
                                title={bn ? 'কপি' : 'Copy'}
                                className="p-2 rounded-xl border border-current/15 hover:border-[#d6b36a] cursor-pointer"
                              >
                                <Copy className={`w-4 h-4 ${copiedKey === w.key ? 'text-[#d6b36a]' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleFavQuranWord({
                                    key: favKey,
                                    surah: selectedSurah,
                                    surahLabel: currentSurahMeta.bnName,
                                    ayah: w.firstAyah,
                                    position: w.firstPosition,
                                    arabic: w.arabic,
                                    transliteration: w.transliteration,
                                    meaningBn: w.meaningBn,
                                    meaningEn: w.meaningEn,
                                    root: w.root,
                                    lemma: w.lemma,
                                    pos: w.pos,
                                    audioUrl: w.audioUrl,
                                  })
                                }
                                title={bn ? 'প্রিয় তালিকায় রাখুন' : 'Save word'}
                                className={`p-2 rounded-xl border cursor-pointer ${
                                  saved
                                    ? 'bg-[#d6b36a]/20 border-[#d6b36a] text-[#d6b36a]'
                                    : 'border-current/15 opacity-70 hover:opacity-100'
                                }`}
                              >
                                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            {w.transliteration && (
                              <p className="text-xs font-semibold text-[#d6b36a]">{w.transliteration}</p>
                            )}
                            <p className="text-sm sm:text-base font-bold">
                              {bn ? w.meaningBn || w.meaningEn : w.meaningEn || w.meaningBn}
                            </p>
                            {bn && w.meaningEn && w.meaningBn && (
                              <p className="text-[11px] opacity-70">{w.meaningEn}</p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-current/10 flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-80">
                            <span className="truncate">
                              {bn ? 'আয়াত:' : 'Ayahs:'}{' '}
                              {w.ayahList
                                .slice(0, 6)
                                .map((a) => numLocal(a, uiLang))
                                .join(', ')}
                              {w.ayahList.length > 6 ? '...' : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setModalState({ ayah: w.firstAyah, wordIdx: w.firstPosition - 1 })
                              }
                              className="font-semibold text-[#d6b36a] hover:underline cursor-pointer shrink-0"
                            >
                              {bn ? 'বিস্তারিত' : 'Details'} →
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {filteredUniqueWords.length > visibleUniqueLimit && (
                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => setVisibleUniqueLimit((v) => v + 60)}
                        className="px-5 py-2.5 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-bold cursor-pointer"
                      >
                        {bn
                          ? `আরো শব্দ দেখুন (${numLocal(filteredUniqueWords.length - visibleUniqueLimit, uiLang)} বাকি)`
                          : `Show more (${filteredUniqueWords.length - visibleUniqueLimit} remaining)`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Verse-by-Verse Interactive Words */}
          {!wbwLoading && !wbwError && surahSubView === 'ayah' && (
            <div className="space-y-3.5">
              {filteredAyahEntries.slice(0, visibleAyahLimit).map(([ayahNo, list]) => (
                <section key={ayahNo} className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${card}`}>
                  <div className="flex items-center justify-between text-xs font-bold text-[#d6b36a]">
                    <span className="tabular-nums">
                      {currentSurahMeta.bnName} · {bn ? `আয়াত ${numLocal(ayahNo, uiLang)}` : `Ayah ${ayahNo}`}
                    </span>
                    <span className="opacity-75 font-normal tabular-nums">
                      {numLocal(list.length, uiLang)} {bn ? 'শব্দ' : 'words'}
                    </span>
                  </div>

                  <div dir="rtl" className="flex flex-wrap gap-2">
                    {list.map((w, idx) => (
                      <button
                        key={`${ayahNo}-${w.position}`}
                        type="button"
                        onClick={() => setModalState({ ayah: ayahNo, wordIdx: idx })}
                        className="rounded-xl border border-current/15 hover:border-[#d6b36a] px-3 py-2 text-center transition cursor-pointer space-y-0.5 min-w-[78px]"
                      >
                        <p dir="rtl" lang="ar" className="font-arabic text-xl sm:text-2xl leading-[1.95]">{w.arabic}</p>
                        <p dir="ltr" className="text-[11px] font-medium opacity-85">
                          {bn ? w.meaningBn || w.meaningEn : w.meaningEn || w.meaningBn}
                        </p>
                      </button>
                    ))}
                  </div>
                </section>
              ))}

              {filteredAyahEntries.length > visibleAyahLimit && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setVisibleAyahLimit((v) => v + 25)}
                    className="px-5 py-2.5 rounded-xl bg-[#101b17] text-[#f0d99a] text-xs font-bold cursor-pointer"
                  >
                    {bn
                      ? `আরো আয়াত দেখুন (${numLocal(filteredAyahEntries.length - visibleAyahLimit, uiLang)} বাকি)`
                      : `Load more verses (${filteredAyahEntries.length - visibleAyahLimit} remaining)`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GLOBAL QURAN ROOT SEARCH (ALL 114 SURAHS) */}
      {mainTab === 'roots' && (
        <div className="space-y-4">
          <section className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${card}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#d6b36a]" />
                  {bn ? 'সমগ্র কুরআনের মূল অক্ষর (Root) ও শব্দ অনুসন্ধান' : 'All-Quran Root & Lemma Index'}
                </h2>
                <p className="text-xs opacity-75 tabular-nums">
                  {rootsData
                    ? bn
                      ? `১১৪ সূরা · ${numLocal(rootsData.totalRoots, uiLang)}টি মূল রুট · ${numLocal(rootsData.totalLemmas, uiLang)}টি মূল রূপ · ${numLocal(rootsData.totalOccurrences, uiLang)}টি মোট শব্দ`
                      : `114 Surahs · ${rootsData.totalRoots} roots · ${rootsData.totalLemmas} lemmas · ${rootsData.totalOccurrences} words`
                    : bn
                    ? 'সকল ১১৪ সূরার শব্দভাণ্ডার থেকে আরবি রুট বা শব্দ খুঁজুন'
                    : 'Search Arabic roots and words across all 114 Surahs'}
                </p>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                dir="auto"
                value={rootQuery}
                onChange={(e) => setRootQuery(e.target.value)}
                placeholder={
                  bn
                    ? 'আরবি মূল অক্ষর বা শব্দ লিখুন (যেমন: رحم, علم, حمد, صبر, كتب, نور)...'
                    : 'Enter Arabic root or word (e.g. رحم, علم, حمد, صبر)...'
                }
                className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-[#d6b36a] ${
                  dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
                }`}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {POPULAR_ROOTS.map((pr) => (
                <button
                  key={pr.root}
                  type="button"
                  onClick={() => setRootQuery(pr.root)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                    rootQuery.trim() === pr.root
                      ? 'bg-[#101b17] text-[#f0d99a] border-[#d6b36a]'
                      : 'border-current/15 opacity-80 hover:opacity-100'
                  }`}
                >
                  {bn ? pr.labelBn : pr.root}
                </button>
              ))}
              {rootQuery && (
                <button
                  type="button"
                  onClick={() => setRootQuery('')}
                  className="px-2.5 py-1.5 rounded-xl border border-current/15 text-xs opacity-70 hover:opacity-100 cursor-pointer"
                >
                  {bn ? 'সব দেখান' : 'Clear'}
                </button>
              )}
            </div>
          </section>

          {rootLoading ? (
            <div className={`rounded-2xl border p-8 flex items-center justify-center gap-2 ${card}`}>
              <Loader2 className="w-5 h-5 animate-spin text-[#d6b36a]" />
              <span className="text-sm">{bn ? 'কুরআন শব্দকোষ খোঁজা হচ্ছে...' : 'Searching Quran roots...'}</span>
            </div>
          ) : !rootsData?.items.length ? (
            <div className={`rounded-2xl border p-8 text-center text-sm opacity-75 ${card}`}>
              {bn
                ? 'এই আরবি রুটে কোনো মিল পাওয়া যায়নি। হরকত ছাড়া আরবি অক্ষর লিখে চেষ্টা করুন।'
                : 'No matching Quranic root found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rootsData.items.map((item) => (
                <article key={item.root} className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${card}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] opacity-70 tabular-nums">
                        {numLocal(item.count, uiLang)} {bn ? 'বার কুরআনে' : 'occurrences'} ·{' '}
                        {numLocal(item.surahCount, uiLang)} {bn ? 'টি সূরায়' : 'Surahs'}
                      </p>
                      <p dir="rtl" lang="ar" className="font-arabic text-3xl text-[#d6b36a] leading-[1.85]">
                        {Array.from(item.root).join(' - ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakArabic(item.lemmas[0] || item.root)}
                      className="p-2 rounded-xl bg-[#101b17] text-[#f0d99a] cursor-pointer"
                      title={bn ? 'উচ্চারণ শুনুন' : 'Listen'}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.lemmas.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold opacity-70">
                        {bn ? 'প্রধান কুরআনি রূপসমূহ:' : 'Primary Quranic Forms:'}
                      </p>
                      <div dir="rtl" className="flex flex-wrap gap-1.5">
                        {item.lemmas.map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => speakArabic(l)}
                            className="px-2.5 py-1 rounded-lg border border-current/15 hover:border-[#d6b36a] font-arabic text-lg leading-[1.85] cursor-pointer"
                            dir="rtl"
                            lang="ar"
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {item.posTags.length > 0 && (
                    <p className="text-[11px] opacity-70">{item.posTags.join(' · ')}</p>
                  )}

                  <div className="pt-2 border-t border-current/10 space-y-1.5">
                    <p className="text-[11px] font-semibold opacity-75">
                      {bn ? 'আয়াত ও বাংলা অর্থ দেখতে ক্লিক করুন:' : 'Open in Surah Word Dictionary:'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.samples.slice(0, 8).map((s, idx) => {
                        const sName = chaptersBn[s.surah]?.n || `সূরা ${toBnDigits(s.surah)}`;
                        return (
                          <button
                            key={`${item.root}-${idx}`}
                            type="button"
                            onClick={() => handleJumpToSurahAyah(s.surah, s.ayah)}
                            className="px-2.5 py-1 rounded-lg bg-[#d6b36a]/15 border border-[#d6b36a]/35 text-[11px] font-semibold hover:bg-[#d6b36a]/25 cursor-pointer tabular-nums"
                          >
                            {bn
                              ? `${sName} ${toBnDigits(s.surah)}:${toBnDigits(s.ayah)}`
                              : `Surah ${s.surah}:${s.ayah}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CURATED ISLAMIC TERMINOLOGY & UNIFIED FAVORITES */}
      {mainTab === 'terms' && (
        <div className="space-y-4">
          <section className={`rounded-2xl border p-4 space-y-3 ${card}`}>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={termQuery}
                  onChange={(e) => setTermQuery(e.target.value)}
                  placeholder={
                    bn
                      ? 'ইসলামিক পরিভাষা, আরবি শব্দ বা বাংলা অর্থ খুঁজুন (যেমন: তাকওয়া, ফরজ, তাওহীদ)...'
                      : 'Search Islamic term, Arabic word, or meaning...'
                  }
                  className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#d6b36a] ${
                    dark ? 'bg-black/25 border-white/15 text-white' : 'bg-white border-[#052e24]/15'
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={() => setFavOnly((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  favOnly
                    ? 'bg-[#d6b36a] text-[#0b4635] border-[#d6b36a]'
                    : 'border-current/15 hover:border-[#d6b36a]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${favOnly ? 'fill-current' : ''}`} />
                {bn ? 'প্রিয় তালিকা' : 'Favorites'} ({numLocal(favTerms.length + favQuranWords.length, uiLang)})
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(termsData?.categories ?? []).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTermCategory(c.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                      termCategory === c.id
                        ? 'bg-[#101b17] text-[#f0d99a] border border-[#d6b36a]/40'
                        : 'border border-current/15 opacity-75 hover:opacity-100'
                    }`}
                  >
                    {bn ? c.bn : c.en}
                  </button>
                ))}
              </div>
              <span className="text-xs opacity-70 tabular-nums">
                {numLocal(filteredTerms.length, uiLang)} {bn ? 'টি পরিভাষা' : 'terms'}
              </span>
            </div>
          </section>

          {/* Saved Quran Words when Favorites Filter Active */}
          {favOnly && favQuranWords.length > 0 && (
            <section className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${card}`}>
              <h3 className="text-sm font-bold text-[#d6b36a]">
                {bn ? 'সংরক্ষিত কুরআনি শব্দসমূহ' : 'Saved Quran Words'} ({numLocal(favQuranWords.length, uiLang)})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {favQuranWords.map((qw) => (
                  <div
                    key={qw.key}
                    className="rounded-xl border border-current/15 p-3.5 flex items-start justify-between gap-2"
                  >
                    <div className="space-y-1 min-w-0">
                      <p dir="rtl" lang="ar" className="font-arabic text-2xl text-[#d6b36a] leading-[1.9]">
                        {qw.arabic}
                      </p>
                      <p className="text-xs font-semibold">
                        {qw.meaningBn || qw.meaningEn}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleJumpToSurahAyah(qw.surah, qw.ayah)}
                        className="text-[11px] text-[#d6b36a] hover:underline cursor-pointer tabular-nums"
                      >
                        {qw.surahLabel} {numLocal(qw.surah, uiLang)}:{numLocal(qw.ayah, uiLang)} →
                      </button>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => playQuranWordAudio(qw)}
                        className="p-2 rounded-lg bg-[#101b17] text-[#f0d99a] cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavQuranWord(qw)}
                        className="p-2 rounded-lg border border-[#d6b36a] text-[#d6b36a] cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5 fill-current" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {termsLoading && !termsData ? (
            <div className={`rounded-2xl border p-8 flex items-center justify-center gap-2 ${card}`}>
              <Loader2 className="w-5 h-5 animate-spin text-[#d6b36a]" />
              <span className="text-sm">{bn ? 'পরিভাষা লোড হচ্ছে...' : 'Loading terms...'}</span>
            </div>
          ) : filteredTerms.length === 0 && !(favOnly && favQuranWords.length > 0) ? (
            <div className={`rounded-2xl border p-8 text-center text-sm opacity-75 ${card}`}>
              {bn ? 'কোনো শব্দ পাওয়া যায়নি।' : 'No matching terms found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTerms.map((w) => {
                const isFav = favTerms.includes(w.id);
                const catMeta = categoryMap[w.category];
                return (
                  <article
                    key={w.id}
                    className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3 transition hover:border-[#d6b36a]/50 ${card}`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-[11px] opacity-70 truncate">
                            {catMeta ? (bn ? catMeta.bn : catMeta.en) : w.category}
                            {w.root ? ` · ${bn ? 'মূল:' : 'Root:'} ${w.root}` : ''}
                          </p>
                          <p dir="rtl" lang="ar" className="font-arabic text-3xl text-[#d6b36a] leading-[1.95]">
                            {w.arabic}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => speakArabic(w.arabic)}
                            className="p-2 rounded-xl bg-[#101b17] text-[#f0d99a] cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                w.id,
                                `${w.arabic} (${w.pronBn} / ${w.pronEn})\n${w.bn}\n${w.noteBn} — ${w.ref}`
                              )
                            }
                            className="p-2 rounded-xl border border-current/15 hover:border-[#d6b36a] cursor-pointer"
                          >
                            <Copy className={`w-4 h-4 ${copiedKey === w.id ? 'text-[#d6b36a]' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFavTerms((prev) =>
                                prev.includes(w.id)
                                  ? prev.filter((x) => x !== w.id)
                                  : [...prev, w.id]
                              )
                            }
                            className={`p-2 rounded-xl border cursor-pointer ${
                              isFav
                                ? 'bg-[#d6b36a]/20 border-[#d6b36a] text-[#d6b36a]'
                                : 'border-current/15 opacity-70 hover:opacity-100'
                            }`}
                          >
                            <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#d6b36a]">
                          {bn ? 'উচ্চারণ:' : 'Pronunciation:'} {w.pronBn} ({w.pronEn})
                        </p>
                        <h3 className="text-sm sm:text-base font-bold leading-snug">
                          {bn ? w.bn : w.en}
                        </h3>
                        {bn && <p className="text-[11px] opacity-65">English: {w.en}</p>}
                      </div>

                      <p className="text-xs opacity-85 leading-relaxed pt-2 border-t border-current/10">
                        {w.noteBn}
                      </p>
                    </div>

                    <p className="text-[11px] opacity-70 flex items-center gap-1.5">
                      <BookOpenText className="w-3.5 h-3.5 text-[#d6b36a] shrink-0" />
                      <span>{w.ref}</span>
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Word Detail Modal (reused from main Quran Reader for full audio, morphology & navigation) */}
      {modalState && wbwData?.verses[modalState.ayah] && (
        <WordDetailModal
          uiLang={uiLang}
          dark={dark}
          surahNumber={selectedSurah}
          surahName={bn ? currentSurahMeta.bnName : currentSurahMeta.enName}
          ayahNumber={modalState.ayah}
          words={wbwData.verses[modalState.ayah]}
          selectedIndex={modalState.wordIdx}
          arabicFontStack='"Scheherazade New", "Amiri", "Noto Naskh Arabic", serif'
          banglaFontStack='"Hind Siliguri", "Noto Sans Bengali", sans-serif'
          onSelectIndex={(idx) =>
            setModalState((prev) => (prev ? { ...prev, wordIdx: idx } : prev))
          }
          onClose={() => setModalState(null)}
        />
      )}
    </div>
  );
}
