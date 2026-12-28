import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  cleanTranslationSegment,
  getTafhimSurahVerses,
  loadTafhimDataset,
  loadTafhimPrefs,
  saveTafhimPrefs,
  toBnDigits,
  type TafhimDataset,
  type TafhimNoteStyle,
} from '../lib/tafhimData';
import {
  DEFAULT_READING_PREFS,
  getArabicFontStack,
  getBanglaFontStack,
  getLineHeightValue,
  type ArabicFontOption,
  type BanglaFontOption,
  type LineSpacingOption,
  type ReadingPrefs,
} from '../lib/readingPrefs';
import { fetchSurahWbw, type WbwSurahData } from '../lib/wordByWordApi';
import type { AyahItem, Bookmark as BookmarkType, SurahSummary, UiLang } from '../types';
import { TafhimArabicText } from './TafhimArabicText';
import { TafhimCommentary } from './TafhimCommentary';
import { WordDetailModal } from './WordDetailModal';

interface QuranReaderProps {
  uiLang: UiLang;
  dark: boolean;
  surahs: SurahSummary[];
  selectedSurah: SurahSummary | null;
  onSelectSurah: (surah: SurahSummary) => void;
  ayahs: AyahItem[];
  loading: boolean;
  error: string | null;
  activeAyahNumber: number | null;
  isPlaying: boolean;
  onPlayAyah: (ayah: AyahItem) => void;
  onPlayFullSurah: () => void;
  bookmarks: BookmarkType[];
  onToggleBookmark: (surah: SurahSummary, ayah: AyahItem) => void;
  arabicSize: number;
  onChangeArabicSize: (size: number) => void;
  readingPrefs: ReadingPrefs;
  onChangeReadingPrefs: (next: ReadingPrefs) => void;
  isSurahOfflineSaved?: boolean;
  offlineDownloading?: boolean;
  offlineProgress?: { done: number; total: number } | null;
  onDownloadSurahOffline?: () => void;
  onRemoveSurahOffline?: () => void;
  onBackToDirectory?: () => void;
}

export function QuranReader({
  uiLang,
  dark,
  surahs,
  selectedSurah,
  onSelectSurah,
  ayahs,
  loading,
  error,
  activeAyahNumber,
  isPlaying,
  onPlayAyah,
  onPlayFullSurah,
  bookmarks,
  onToggleBookmark,
  arabicSize,
  onChangeArabicSize,
  readingPrefs,
  onChangeReadingPrefs,
  isSurahOfflineSaved = false,
  offlineDownloading = false,
  offlineProgress = null,
  onDownloadSurahOffline,
  onRemoveSurahOffline,
  onBackToDirectory,
}: QuranReaderProps) {
  const [surahQuery, setSurahQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'Meccan' | 'Medinan'>('all');
  const [showBangla, setShowBangla] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showTranslit, setShowTranslit] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [mobileSurahOpen, setMobileSurahOpen] = useState(false);

  // Offline Tafhimul Quran data for 100% accurate Arabic, Bangla meaning, and inline footnote badges
  const [tafhimData, setTafhimData] = useState<TafhimDataset | null>(null);
  const [noteStyle, setNoteStyle] = useState<TafhimNoteStyle>(() => loadTafhimPrefs().noteStyle);
  const [tajweed, setTajweed] = useState<boolean>(() => loadTafhimPrefs().tajweed);
  const [activeInlineNote, setActiveInlineNote] = useState<
    Record<number, { marker: string; clauseText: string; html: string }>
  >({});
  const [popupNote, setPopupNote] = useState<{
    marker: string;
    clauseText: string;
    html: string;
  } | null>(null);

  // Word-by-word interactive learning state
  const [wbwData, setWbwData] = useState<WbwSurahData | null>(null);
  const [wbwLoading, setWbwLoading] = useState(false);
  const [showInlineGloss, setShowInlineGloss] = useState(false);
  const [selectedWordModal, setSelectedWordModal] = useState<{
    ayahNumber: number;
    wordIndex: number;
  } | null>(null);

  // Refs for Audio Follow Along smooth auto-scroll
  const ayahRefs = useRef<Record<number, HTMLElement | null>>({});

  const arabicFontStack = getArabicFontStack(readingPrefs.arabicFont);
  const banglaFontStack = getBanglaFontStack(readingPrefs.banglaFont);
  const bnLineHeight = getLineHeightValue(readingPrefs.lineSpacing, 'bn');
  const enLineHeight = getLineHeightValue(readingPrefs.lineSpacing, 'en');
  const arLineHeight = getLineHeightValue(readingPrefs.lineSpacing, 'ar');

  useEffect(() => {
    let active = true;
    loadTafhimDataset()
      .then((d) => {
        if (active) setTafhimData(d);
      })
      .catch(() => {
        // Silently fall back to API translation if offline gzip is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const tafhimVersesByNum = useMemo(() => {
    const map = new Map<number, { id: number; arabic: string; segments: Array<[number, string, string, string]> }>();
    if (!tafhimData || !selectedSurah) return map;
    const verses = getTafhimSurahVerses(tafhimData, selectedSurah.number);
    for (const v of verses) {
      map.set(v.n, {
        id: v.i,
        arabic: v.t,
        segments: tafhimData.expl[String(v.i)] ?? [],
      });
    }
    return map;
  }, [tafhimData, selectedSurah]);

  // Surah 1 (Al-Fatiha) in api.alquran.cloud puts Bismillah as Ayah 1 and combines verses 6+7 into Ayah 7,
  // whereas Tafhimul Quran puts Bismillah separately ('*') and numbers Al-Hamdu as 1 through Wala ad-Dallin as 7.
  const getTafhimEntryForAyah = (numberInSurah: number) => {
    if (!tafhimData || !selectedSurah) return null;
    if (selectedSurah.number === 1) {
      if (numberInSurah === 1) {
        return {
          arabic: tafhimData.bism[0],
          segments: [
            [1, tafhimData.bism[1], tafhimData.bism[2] || '*', tafhimData.bism[3]] as [
              number,
              string,
              string,
              string
            ],
          ],
        };
      }
      if (numberInSurah >= 2 && numberInSurah <= 6) {
        const entry = tafhimVersesByNum.get(numberInSurah - 1);
        return entry ? { arabic: entry.arabic, segments: entry.segments } : null;
      }
      if (numberInSurah === 7) {
        const v6 = tafhimVersesByNum.get(6);
        const v7 = tafhimVersesByNum.get(7);
        if (!v6 && !v7) return null;
        return {
          arabic: [v6?.arabic, v7?.arabic].filter(Boolean).join(' '),
          segments: [...(v6?.segments ?? []), ...(v7?.segments ?? [])],
        };
      }
      return null;
    }
    const entry = tafhimVersesByNum.get(numberInSurah);
    return entry ? { arabic: entry.arabic, segments: entry.segments } : null;
  };

  const handleFootnoteClick = (
    verseKey: number,
    note: { marker: string; clauseText: string; html: string }
  ) => {
    if (noteStyle === 'popup') {
      setPopupNote(note);
      return;
    }
    setActiveInlineNote((prev) => {
      const existing = prev[verseKey];
      if (existing && existing.marker === note.marker && existing.html === note.html) {
        const copy = { ...prev };
        delete copy[verseKey];
        return copy;
      }
      return { ...prev, [verseKey]: note };
    });
  };

  const handleSetNoteStyle = (next: TafhimNoteStyle) => {
    setNoteStyle(next);
    setActiveInlineNote({});
    setPopupNote(null);
    const cur = loadTafhimPrefs();
    saveTafhimPrefs({ ...cur, noteStyle: next });
  };

  const handleToggleTajweed = (next: boolean) => {
    setTajweed(next);
    const cur = loadTafhimPrefs();
    saveTafhimPrefs({ ...cur, tajweed: next });
  };

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    return surahs.filter((s) => {
      if (revelationFilter !== 'all' && s.revelationType !== revelationFilter) return false;
      if (!q) return true;
      return (
        String(s.number).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.name.includes(q)
      );
    });
  }, [surahs, surahQuery, revelationFilter]);

  useEffect(() => {
    setActiveInlineNote({});
    setPopupNote(null);
    setSelectedWordModal(null);
  }, [selectedSurah?.number]);

  // Fetch genuine Word-by-Word data (Bangla/English meanings, Root Word/Lemma/POS, word audio)
  useEffect(() => {
    if (!selectedSurah || !readingPrefs.wordByWordMode) return;
    let active = true;
    setWbwLoading(true);
    fetchSurahWbw(selectedSurah.number)
      .then((data) => {
        if (active) setWbwData(data);
      })
      .catch(() => {
        if (active) setWbwData(null);
      })
      .finally(() => {
        if (active) setWbwLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSurah, readingPrefs.wordByWordMode]);

  // Audio Follow Along: smoothly scroll to the currently active ayah while playing
  useEffect(() => {
    if (!readingPrefs.autoScrollFollow || !isPlaying || activeAyahNumber == null) return;
    const node = ayahRefs.current[activeAyahNumber];
    if (!node) return;
    const timer = window.setTimeout(() => {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [activeAyahNumber, isPlaying, readingPrefs.autoScrollFollow, selectedSurah?.number]);

  const handleCopy = (ayah: AyahItem) => {
    if (!selectedSurah) return;
    const tv = getTafhimEntryForAyah(ayah.numberInSurah);
    const bnText = tv
      ? tv.segments.map((s) => cleanTranslationSegment(s[1])).filter(Boolean).join(' ')
      : ayah.bangla;
    const text = [
      `${selectedSurah.englishName} (${selectedSurah.number}:${ayah.numberInSurah})`,
      tv?.arabic || ayah.arabic,
      showBangla ? bnText : '',
      showEnglish ? ayah.english : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(ayah.numberInSurah);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const bookmarkedKeys = useMemo(
    () => new Set(bookmarks.map((b) => `${b.surahNumber}:${b.ayahNumber}`)),
    [bookmarks]
  );

  const prevSurah = selectedSurah ? surahs.find((s) => s.number === selectedSurah.number - 1) : null;
  const nextSurah = selectedSurah ? surahs.find((s) => s.number === selectedSurah.number + 1) : null;

  const cardClass = dark
    ? 'bg-[#080f0d] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] gap-4 lg:gap-6 xl:gap-8 items-start">
      {/* Mobile & Portrait Tablet Quick Surah Picker Bar */}
      <div className="lg:hidden flex items-stretch gap-2">
        <button
          type="button"
          disabled={!prevSurah}
          onClick={() => prevSurah && onSelectSurah(prevSurah)}
          aria-label={uiLang === 'bn' ? 'পূর্ববর্তী সূরা' : 'Previous Surah'}
          className={`hidden md:flex w-12 min-h-[52px] rounded-2xl border items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 transition ${cardClass}`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setMobileSurahOpen((v) => !v)}
          className={`flex-1 min-w-0 min-h-[52px] rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 shadow-xs cursor-pointer ${cardClass}`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#101b17] text-[#f0d99a] text-xs font-bold flex items-center justify-center shrink-0">
              {selectedSurah ? (uiLang === 'bn' ? toBnDigits(selectedSurah.number) : selectedSurah.number) : 1}
            </span>
            <span className="min-w-0 text-left">
              <span className="block text-sm font-bold truncate">
                {selectedSurah?.englishName ?? (uiLang === 'bn' ? 'সূরা নির্বাচন করুন' : 'Select Surah')}
              </span>
              <span className="block text-[11px] opacity-65 truncate">
                {selectedSurah
                  ? `${selectedSurah.englishNameTranslation} · ${uiLang === 'bn' ? toBnDigits(selectedSurah.numberOfAyahs) : selectedSurah.numberOfAyahs} ${
                      uiLang === 'bn' ? 'আয়াত' : 'ayahs'
                    }`
                  : ''}
              </span>
            </span>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-[#d6b36a]/20 text-[#0b4635] dark:text-[#f0d99a] text-xs font-bold shrink-0">
            {mobileSurahOpen
              ? uiLang === 'bn'
                ? 'বন্ধ করুন'
                : 'Hide'
              : uiLang === 'bn'
                ? 'সূরা পরিবর্তন'
                : 'Change'}
          </span>
        </button>
        <button
          type="button"
          disabled={!nextSurah}
          onClick={() => nextSurah && onSelectSurah(nextSurah)}
          aria-label={uiLang === 'bn' ? 'পরবর্তী সূরা' : 'Next Surah'}
          className={`hidden md:flex w-12 min-h-[52px] rounded-2xl border items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 transition ${cardClass}`}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Sidebar: 114 Surahs Directory (sticky 260px rail on 1024px, 300px on xl+, collapsible on portrait tablets/mobile) */}
      <aside
        className={`${
          mobileSurahOpen ? 'block' : 'hidden lg:block'
        } rounded-2xl border overflow-hidden lg:sticky lg:top-20 ${cardClass} shadow-sm`}
      >
        <div className="p-4 border-b border-current/10 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              placeholder={uiLang === 'bn' ? 'সূরা খুঁজুন (নাম বা নম্বর)...' : 'Search Surah name or #...'}
              className={`w-full pl-9 pr-3 py-2 text-sm rounded-xl border outline-none transition ${
                dark
                  ? 'bg-[#080f0d] border-white/15 focus:border-[#d6b36a] text-white placeholder:text-white/40'
                  : 'bg-[#f8f6f0] border-[#052e24]/15 focus:border-[#052e24] placeholder:text-[#052e24]/45'
              }`}
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {(['all', 'Meccan', 'Medinan'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setRevelationFilter(f)}
                className={`flex-1 min-h-[38px] lg:min-h-[34px] py-2 rounded-lg font-medium transition cursor-pointer ${
                  revelationFilter === f
                    ? 'bg-[#101b17] text-[#f0d99a]'
                    : dark
                    ? 'bg-white/5 hover:bg-white/10 opacity-75'
                    : 'bg-[#f8f6f0] hover:bg-[#e8e1d0] opacity-80'
                }`}
              >
                {f === 'all'
                  ? uiLang === 'bn'
                    ? 'সব (১১৪)'
                    : 'All'
                  : f === 'Meccan'
                  ? uiLang === 'bn'
                    ? 'মাক্কী'
                    : 'Meccan'
                  : uiLang === 'bn'
                  ? 'মাদানী'
                  : 'Medinan'}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[300px] lg:max-h-[calc(100vh-220px)] overflow-y-auto divide-y divide-current/8">
          {filteredSurahs.map((s) => {
            const active = selectedSurah?.number === s.number;
            return (
              <button
                key={s.number}
                type="button"
                onClick={() => {
                  onSelectSurah(s);
                  setMobileSurahOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition cursor-pointer ${
                  active
                    ? dark
                      ? 'bg-[#d6b36a]/15 text-[#f0d99a] font-semibold border-r-2 border-[#d6b36a]'
                      : 'bg-[#101b17] text-[#f5f2ea]'
                    : dark
                    ? 'hover:bg-white/5'
                    : 'hover:bg-[#f8f6f0]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      active
                        ? 'bg-[#d6b36a] text-[#052e24]'
                        : dark
                        ? 'bg-white/10 text-[#f0d99a]'
                        : 'bg-[#101b17]/8 text-[#0b4635]'
                    }`}
                  >
                    {s.number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{s.englishName}</p>
                    <p
                      className={`text-xs truncate ${
                        active && !dark ? 'text-[#a8b3aa]' : 'opacity-60'
                      }`}
                    >
                      {s.englishNameTranslation} · {s.numberOfAyahs}{' '}
                      {uiLang === 'bn' ? 'আয়াত' : 'ayahs'}
                    </p>
                  </div>
                </div>
                <span
                  dir="rtl"
                  lang="ar"
                  className={`font-arabic text-base shrink-0 ${
                    active ? 'text-[#f0d99a]' : dark ? 'text-[#d6b36a]' : 'text-[#0b4635]'
                  }`}
                >
                  {s.name.replace('سُورَةُ ', '')}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Ayah Reader */}
      <section className="min-w-0">
        <div className="max-w-[920px] xl:mx-auto space-y-5 lg:space-y-6">
        {selectedSurah && (
          <div className="rounded-2xl overflow-hidden shadow-md bg-[#052e24] text-[#f5f2ea] islamic-pattern border border-[#d6b36a]/30">
            <div className="px-4 sm:px-6 py-5 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                {onBackToDirectory && (
                  <button
                    type="button"
                    onClick={onBackToDirectory}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 mb-3 rounded-xl bg-white/10 hover:bg-white/20 border border-[#d6b36a]/30 text-xs font-semibold text-[#f0d99a] cursor-pointer transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {uiLang === 'bn' ? '১১৪ সূরার তালিকা' : 'All 114 Surahs'}
                  </button>
                )}
                <p className="text-xs uppercase tracking-[0.2em] text-[#f0d99a] font-semibold">
                  {selectedSurah.revelationType === 'Meccan'
                    ? uiLang === 'bn'
                      ? 'মাক্কী সূরা'
                      : 'Meccan Surah'
                    : uiLang === 'bn'
                    ? 'মাদানী সূরা'
                    : 'Medinan Surah'}{' '}
                  · {uiLang === 'bn' ? toBnDigits(selectedSurah.numberOfAyahs) : selectedSurah.numberOfAyahs} {uiLang === 'bn' ? 'আয়াত' : 'Ayahs'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold mt-1 flex items-center gap-3 flex-wrap">
                  <span>
                    {uiLang === 'bn' ? toBnDigits(selectedSurah.number) : selectedSurah.number}. {selectedSurah.englishName}
                  </span>
                  <span dir="rtl" lang="ar" className="font-arabic text-[#f0d99a] font-normal text-3xl">
                    {selectedSurah.name}
                  </span>
                </h2>
                <p className="text-sm text-[#a8b3aa] mt-0.5">
                  {selectedSurah.englishNameTranslation}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={onPlayFullSurah}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#0b4635] text-sm font-semibold shadow transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {uiLang === 'bn' ? 'সম্পূর্ণ সূরা শুনুন' : 'Play Full Surah'}
                </button>
                {onDownloadSurahOffline && onRemoveSurahOffline && (
                  <button
                    type="button"
                    disabled={offlineDownloading}
                    onClick={() =>
                      isSurahOfflineSaved ? onRemoveSurahOffline() : onDownloadSurahOffline()
                    }
                    aria-label={
                      isSurahOfflineSaved
                        ? uiLang === 'bn'
                          ? 'অফলাইন অডিও মুছে ফেলুন'
                          : 'Remove offline audio'
                        : uiLang === 'bn'
                        ? 'অফলাইনে অডিও সেভ করুন'
                        : 'Save surah audio offline'
                    }
                    title={
                      isSurahOfflineSaved
                        ? uiLang === 'bn'
                          ? 'অফলাইন অডিও মুছে ফেলুন'
                          : 'Remove offline audio'
                        : uiLang === 'bn'
                        ? 'অফলাইনে অডিও সেভ করুন'
                        : 'Save surah audio offline'
                    }
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer disabled:opacity-60 ${
                      isSurahOfflineSaved
                        ? 'bg-emerald-500/20 border-emerald-300/45 text-emerald-100 hover:bg-red-500/25 hover:border-red-300/40'
                        : 'bg-white/10 hover:bg-white/15 border-white/15'
                    }`}
                  >
                    {offlineDownloading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#f0d99a]" />
                    ) : isSurahOfflineSaved ? (
                      <Trash2 className="w-4 h-4" />
                    ) : (
                      <Download className="w-4 h-4 text-[#f0d99a]" />
                    )}
                    <span className="hidden sm:inline font-bengali text-xs font-semibold">
                      {offlineDownloading
                        ? offlineProgress
                          ? `${Math.round((offlineProgress.done / Math.max(1, offlineProgress.total)) * 100)}%`
                          : uiLang === 'bn'
                          ? 'সেভ হচ্ছে...'
                          : 'Saving...'
                        : isSurahOfflineSaved
                        ? uiLang === 'bn'
                          ? 'অফলাইনে সেভ আছে'
                          : 'Saved Offline'
                        : uiLang === 'bn'
                        ? 'অফলাইনে সেভ'
                        : 'Save Offline'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowControls((v) => !v)}
                  aria-expanded={showControls}
                  aria-label={uiLang === 'bn' ? 'ফন্ট ও সেটিংস' : 'Fonts & Display'}
                  title={uiLang === 'bn' ? 'ফন্ট ও সেটিংস' : 'Fonts & Display'}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm cursor-pointer transition"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span className="hidden sm:inline font-bengali">
                    {uiLang === 'bn' ? 'ফন্ট ও সেটিংস' : 'Fonts & Display'}
                  </span>
                </button>
              </div>
            </div>

            {showControls && (
              <div className="px-4 sm:px-6 py-4 bg-black/30 border-t border-white/10 space-y-4 text-xs">
                {/* Toggles Row */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali">
                    <input
                      type="checkbox"
                      checked={showBangla}
                      onChange={(e) => setShowBangla(e.target.checked)}
                      className="accent-[#d6b36a]"
                    />
                    <span>{uiLang === 'bn' ? 'বাংলা অনুবাদ' : 'Bangla Translation'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali">
                    <input
                      type="checkbox"
                      checked={showEnglish}
                      onChange={(e) => setShowEnglish(e.target.checked)}
                      className="accent-[#d6b36a]"
                    />
                    <span>{uiLang === 'bn' ? 'ইংরেজি অনুবাদ' : 'English Translation'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali">
                    <input
                      type="checkbox"
                      checked={showTranslit}
                      onChange={(e) => setShowTranslit(e.target.checked)}
                      className="accent-[#d6b36a]"
                    />
                    <span>{uiLang === 'bn' ? 'উচ্চারণ' : 'Transliteration'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali">
                    <input
                      type="checkbox"
                      checked={tajweed}
                      onChange={(e) => handleToggleTajweed(e.target.checked)}
                      className="accent-[#d6b36a]"
                    />
                    <span>{uiLang === 'bn' ? 'কালার তাজবীদ' : 'Tajweed Colors'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali">
                    <input
                      type="checkbox"
                      checked={readingPrefs.autoScrollFollow}
                      onChange={(e) =>
                        onChangeReadingPrefs({
                          ...readingPrefs,
                          autoScrollFollow: e.target.checked,
                        })
                      }
                      className="accent-[#d6b36a]"
                    />
                    <span>
                      {uiLang === 'bn' ? 'অডিও ফলো-অ্যালং স্ক্রোল' : 'Auto-Scroll with Audio'}
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali">
                    <input
                      type="checkbox"
                      checked={readingPrefs.wordByWordMode}
                      onChange={(e) =>
                        onChangeReadingPrefs({
                          ...readingPrefs,
                          wordByWordMode: e.target.checked,
                        })
                      }
                      className="accent-[#d6b36a]"
                    />
                    <span>
                      {uiLang === 'bn' ? 'শব্দভিত্তিক শেখা (ক্লিকেবল)' : 'Word Learning Mode'}
                    </span>
                  </label>
                  {readingPrefs.wordByWordMode && (
                    <label className="inline-flex items-center gap-2 cursor-pointer font-bengali">
                      <input
                        type="checkbox"
                        checked={showInlineGloss}
                        onChange={(e) => setShowInlineGloss(e.target.checked)}
                        className="accent-[#d6b36a]"
                      />
                      <span>
                        {uiLang === 'bn' ? 'শব্দের নিচে অর্থ দেখান' : 'Show Word Meanings'}
                      </span>
                    </label>
                  )}
                </div>

                {/* Font Customization Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-3 border-t border-white/10">
                  <div className="space-y-1.5">
                    <label className="block font-semibold text-[#f0d99a] font-bengali">
                      {uiLang === 'bn' ? 'আরবি ফন্ট' : 'Arabic Font'}
                    </label>
                    <select
                      value={readingPrefs.arabicFont}
                      onChange={(e) =>
                        onChangeReadingPrefs({
                          ...readingPrefs,
                          arabicFont: e.target.value as ArabicFontOption,
                        })
                      }
                      className="w-full rounded-lg bg-[#101b17] border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#d6b36a]"
                    >
                      <option value="Scheherazade New">Scheherazade New (Classic)</option>
                      <option value="Amiri Quran">Amiri Quran (Uthmani)</option>
                      <option value="Amiri">Amiri (Naskh)</option>
                      <option value="Noto Naskh Arabic">Noto Naskh Arabic</option>
                    </select>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="opacity-80 font-bengali">
                        {uiLang === 'bn' ? 'সাইজ' : 'Size'}
                      </span>
                      <input
                        type="range"
                        min={20}
                        max={48}
                        value={arabicSize}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          onChangeArabicSize(v);
                          onChangeReadingPrefs({ ...readingPrefs, arabicSize: v });
                        }}
                        className="flex-1 accent-[#d6b36a]"
                      />
                      <span className="tabular-nums w-9 text-right">{arabicSize}px</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-semibold text-[#f0d99a] font-bengali">
                      {uiLang === 'bn' ? 'বাংলা ফন্ট' : 'Bangla Font'}
                    </label>
                    <select
                      value={readingPrefs.banglaFont}
                      onChange={(e) =>
                        onChangeReadingPrefs({
                          ...readingPrefs,
                          banglaFont: e.target.value as BanglaFontOption,
                        })
                      }
                      className="w-full rounded-lg bg-[#101b17] border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#d6b36a]"
                    >
                      <option value="Hind Siliguri">Hind Siliguri (Clear)</option>
                      <option value="Noto Sans Bengali">Noto Sans Bengali</option>
                      <option value="Noto Serif Bengali">Noto Serif Bengali</option>
                    </select>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="opacity-80 font-bengali">
                        {uiLang === 'bn' ? 'সাইজ' : 'Size'}
                      </span>
                      <input
                        type="range"
                        min={13}
                        max={28}
                        value={readingPrefs.banglaSize}
                        onChange={(e) =>
                          onChangeReadingPrefs({
                            ...readingPrefs,
                            banglaSize: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-[#d6b36a]"
                      />
                      <span className="tabular-nums w-9 text-right">{readingPrefs.banglaSize}px</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-semibold text-[#f0d99a] font-bengali">
                      {uiLang === 'bn' ? 'ইংরেজি ও লাইন ফাঁকা' : 'English & Spacing'}
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="opacity-80 font-bengali">
                        {uiLang === 'bn' ? 'ইংরেজি' : 'EN Size'}
                      </span>
                      <input
                        type="range"
                        min={12}
                        max={24}
                        value={readingPrefs.englishSize}
                        onChange={(e) =>
                          onChangeReadingPrefs({
                            ...readingPrefs,
                            englishSize: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-[#d6b36a]"
                      />
                      <span className="tabular-nums w-9 text-right">
                        {readingPrefs.englishSize}px
                      </span>
                    </div>
                    <div className="flex items-center gap-1 bg-black/25 p-0.5 rounded-lg">
                      {(['compact', 'normal', 'spacious'] as LineSpacingOption[]).map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() =>
                            onChangeReadingPrefs({ ...readingPrefs, lineSpacing: sp })
                          }
                          className={`flex-1 py-1 rounded-md font-semibold cursor-pointer font-bengali ${
                            readingPrefs.lineSpacing === sp
                              ? 'bg-[#d6b36a] text-[#0b4635]'
                              : 'text-[#a8b3aa] hover:text-white'
                          }`}
                        >
                          {sp === 'compact'
                            ? uiLang === 'bn'
                              ? 'কম'
                              : 'Tight'
                            : sp === 'normal'
                            ? uiLang === 'bn'
                              ? 'স্বাভাবিক'
                              : 'Normal'
                            : uiLang === 'bn'
                            ? 'বেশি'
                            : 'Wide'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Note style & Reset */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <div className="inline-flex items-center gap-1 bg-black/25 p-0.5 rounded-lg">
                    {(['inline', 'popup'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleSetNoteStyle(st)}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer font-bengali ${
                          noteStyle === st
                            ? 'bg-[#d6b36a] text-[#0b4635]'
                            : 'text-[#a8b3aa] hover:text-white'
                        }`}
                      >
                        {st === 'inline'
                          ? uiLang === 'bn'
                            ? 'টীকা: ইনলাইন'
                            : 'Inline Notes'
                          : uiLang === 'bn'
                          ? 'টীকা: পপআপ'
                          : 'Popup Notes'}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeReadingPrefs(DEFAULT_READING_PREFS);
                      onChangeArabicSize(DEFAULT_READING_PREFS.arabicSize);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer font-bengali"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {uiLang === 'bn' ? 'ডিফল্ট ফন্ট' : 'Reset Defaults'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bismillah header (except At-Tawbah 9 and Al-Fatihah 1 where it's Ayah 1) with authentic Tafhim '*' footnote */}
        {selectedSurah && selectedSurah.number !== 1 && selectedSurah.number !== 9 && !loading && (
          <div className={`py-4 px-5 rounded-2xl border ${cardClass}`}>
            <TafhimArabicText
              text={tafhimData?.bism[0] ?? 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'}
              tajweed={tajweed}
              isDark={dark}
              fontFamily={arabicFontStack}
              fontSize={Math.max(24, arabicSize)}
              lineHeight={arLineHeight}
              color={dark ? '#f0d99a' : '#052e24'}
              align="center"
            />
            <div className="text-sm mt-1.5 font-bengali text-center leading-relaxed">
              <span>
                {uiLang === 'bn'
                  ? tafhimData?.bism[1] ?? 'পরম করুণাময় ও অসীম দয়ালু আল্লাহ্‌র নামে শুরু করছি।'
                  : 'In the name of Allah, the Entirely Merciful, the Especially Merciful'}
              </span>
              {tafhimData?.bism[3] && uiLang === 'bn' && (
                <button
                  type="button"
                  title="বিসমিল্লাহর তাফসীর দেখুন"
                  onClick={() =>
                    handleFootnoteClick(0, {
                      marker: tafhimData.bism[2] || '*',
                      clauseText: tafhimData.bism[1],
                      html: tafhimData.bism[3],
                    })
                  }
                  className={`tafhim-badge border ${
                    activeInlineNote[0]
                      ? 'bg-[#101b17] border-[#052e24] text-[#f0d99a]'
                      : dark
                      ? 'bg-[#d6b36a]/15 border-[#d6b36a]/60 text-[#f0d99a]'
                      : 'bg-[#f8f3e4] border-[#c9a227] text-[#6d570f]'
                  }`}
                >
                  {tafhimData.bism[2] || '*'}
                </button>
              )}
            </div>
            {noteStyle === 'inline' && activeInlineNote[0] && (
              <div
                className={`mt-4 rounded-xl border p-4 text-left ${
                  dark
                    ? 'bg-[#080f0d] border-[#d6b36a]/25'
                    : 'bg-[#f0eee8] border-[#d8d2c3]'
                }`}
              >
                <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-current/10">
                  <span className="font-semibold text-sm font-bengali">
                    তাফহীম টীকা {activeInlineNote[0].marker}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveInlineNote((prev) => {
                        const copy = { ...prev };
                        delete copy[0];
                        return copy;
                      })
                    }
                    className="text-xs opacity-70 hover:opacity-100 cursor-pointer font-bengali"
                  >
                    বন্ধ করুন
                  </button>
                </div>
                <TafhimCommentary
                  html={activeInlineNote[0].html}
                  fontFamily={banglaFontStack}
                  fontSize={Math.max(14, readingPrefs.banglaSize - 2)}
                  textColor={dark ? '#e6efe9' : '#1e2b27'}
                  headingColor={dark ? '#f0d99a' : '#0b4635'}
                />
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className={`rounded-2xl border p-12 flex flex-col items-center justify-center gap-3 ${cardClass}`}>
            <Loader2 className="w-8 h-8 animate-spin text-[#d6b36a]" />
            <p className="text-sm opacity-75">
              {uiLang === 'bn' ? 'আয়াত ও অনুবাদ লোড হচ্ছে...' : 'Loading verses and translations...'}
            </p>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-sm text-amber-800 dark:text-amber-200">
            {error}
          </div>
        )}

        {!loading && !error && ayahs.length > 0 && (
          <div className="space-y-4">
            {ayahs.map((ayah) => {
              const isCurrent = activeAyahNumber === ayah.numberInSurah;
              const isBookmarked = selectedSurah
                ? bookmarkedKeys.has(`${selectedSurah.number}:${ayah.numberInSurah}`)
                : false;
              const verseWords = wbwData?.verses[ayah.numberInSurah];

              return (
                <article
                  key={ayah.number}
                  ref={(el) => {
                    ayahRefs.current[ayah.numberInSurah] = el;
                  }}
                  className={`rounded-2xl border p-5 sm:p-6 lg:p-7 xl:p-8 transition-all scroll-mt-24 ${cardClass} ${
                    isCurrent
                      ? dark
                        ? 'border-[#d6b36a] bg-[#101b17] shadow-[0_4px_24px_rgba(0,0,0,0.45)]'
                        : 'border-[#d6b36a] bg-[#f8f6f0] shadow-[0_4px_20px_rgba(214,179,106,0.18)]'
                      : 'hover:border-[#d6b36a]/45 shadow-xs'
                  }`}
                >
                  {/* Top action row */}
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-current/8">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="inline-flex items-center justify-center min-w-[2.2rem] h-8 px-2 rounded-lg bg-[#052e24] text-[#f0d99a] text-xs font-bold tabular-nums">
                        {selectedSurah?.number}:{ayah.numberInSurah}
                      </span>
                      <span className="text-[11px] opacity-60">
                        {uiLang === 'bn' ? `পারা ${ayah.juz} · পৃষ্ঠা ${ayah.page}` : `Juz ${ayah.juz} · Page ${ayah.page}`}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#d6b36a]/20 text-[#d6b36a] border border-[#d6b36a]/30 font-bengali">
                          {isPlaying
                            ? uiLang === 'bn'
                              ? 'চলছে'
                              : 'Playing'
                            : uiLang === 'bn'
                            ? 'বিরত'
                            : 'Paused'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlayAyah(ayah)}
                        aria-label={uiLang === 'bn' ? 'আয়াত শুনুন' : 'Play Ayah'}
                        title={uiLang === 'bn' ? 'আয়াত শুনুন' : 'Play Ayah'}
                        className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                          isCurrent && isPlaying
                            ? 'bg-[#d6b36a] text-[#0b4635]'
                            : dark
                            ? 'hover:bg-white/10 text-[#f0d99a]'
                            : 'hover:bg-[#101b17]/8 text-[#0b4635]'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </button>

                      {selectedSurah && (
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(selectedSurah, ayah)}
                          aria-label={uiLang === 'bn' ? 'বুকমার্ক' : 'Bookmark'}
                          title={uiLang === 'bn' ? 'বুকমার্ক' : 'Bookmark'}
                          className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                            isBookmarked
                              ? 'text-[#d6b36a]'
                              : dark
                              ? 'hover:bg-white/10 opacity-70'
                              : 'hover:bg-[#101b17]/8 opacity-70'
                          }`}
                        >
                          {isBookmarked ? (
                            <BookmarkCheck className="w-4 h-4 fill-current" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopy(ayah)}
                        aria-label={uiLang === 'bn' ? 'কপি করুন' : 'Copy Ayah'}
                        title={uiLang === 'bn' ? 'কপি করুন' : 'Copy Ayah'}
                        className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                          dark ? 'hover:bg-white/10 opacity-70' : 'hover:bg-[#101b17]/8 opacity-70'
                        }`}
                      >
                        {copiedId === ayah.numberInSurah ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Arabic Text: Clickable Word-by-Word Learning or Full Tajweed Line */}
                  {readingPrefs.wordByWordMode && verseWords && verseWords.length > 0 ? (
                    <div className="pt-5 pb-4 space-y-2">
                      <div
                        dir="rtl"
                        className="flex flex-wrap gap-x-2.5 gap-y-3 items-start justify-start"
                      >
                        {verseWords.map((word, wIdx) => {
                          const isWordSelected =
                            selectedWordModal?.ayahNumber === ayah.numberInSurah &&
                            selectedWordModal?.wordIndex === wIdx;
                          return (
                            <button
                              key={`${ayah.numberInSurah}-w-${word.position}`}
                              type="button"
                              onClick={() =>
                                setSelectedWordModal({
                                  ayahNumber: ayah.numberInSurah,
                                  wordIndex: wIdx,
                                })
                              }
                              title={
                                uiLang === 'bn'
                                  ? `${word.meaningBn || word.meaningEn} — বিস্তারিত দেখতে ক্লিক করুন`
                                  : `${word.meaningEn || word.meaningBn} — tap for details`
                              }
                              className={`group flex flex-col items-center rounded-xl px-2 py-1 transition cursor-pointer border ${
                                isWordSelected
                                  ? 'bg-[#d6b36a]/25 border-[#d6b36a] shadow-xs'
                                  : dark
                                  ? 'border-transparent hover:bg-white/10 hover:border-[#d6b36a]/35'
                                  : 'border-transparent hover:bg-[#101b17]/6 hover:border-[#052e24]/25'
                              }`}
                            >
                              <span
                                dir="rtl"
                                lang="ar"
                                style={{
                                  fontFamily: arabicFontStack,
                                  fontSize: `${arabicSize}px`,
                                  lineHeight: Math.max(1.85, arLineHeight * 0.85),
                                  letterSpacing: 0,
                                  fontSynthesisWeight: 'none',
                                  fontSynthesisStyle: 'none',
                                }}
                                className={`font-normal ${
                                  dark
                                    ? 'text-[#f8f3e6] group-hover:text-[#f0d99a]'
                                    : 'text-[#052e24] group-hover:text-[#0b4635]'
                                }`}
                              >
                                {word.arabic}
                              </span>
                              {showInlineGloss && (
                                <span
                                  dir="ltr"
                                  lang={uiLang === 'bn' ? 'bn' : 'en'}
                                  style={{ fontFamily: banglaFontStack }}
                                  className="text-[11px] leading-[1.5] opacity-80 mt-1 max-w-[116px] text-center font-bengali"
                                >
                                  {uiLang === 'bn' ? word.meaningBn : word.meaningEn}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {!wbwLoading && (
                        <p className="text-[11px] opacity-50 font-bengali text-right">
                          {uiLang === 'bn'
                            ? 'যেকোনো আরবি শব্দে ক্লিক করুন — অর্থ, উচ্চারণ, মূল শব্দ ও অডিও'
                            : 'Tap any Arabic word for meaning, transliteration, root word & audio'}
                        </p>
                      )}
                    </div>
                  ) : (
                    <TafhimArabicText
                      text={getTafhimEntryForAyah(ayah.numberInSurah)?.arabic || ayah.arabic}
                      tajweed={tajweed}
                      isDark={dark}
                      fontFamily={arabicFontStack}
                      fontSize={arabicSize}
                      lineHeight={arLineHeight}
                      color={dark ? '#f8f3e6' : '#052e24'}
                      align="right"
                      className="pt-5 pb-4"
                    />
                  )}

                  {/* Transliteration */}
                  {(showTranslit || showBangla || showEnglish) && (
                    <div className="border-t border-current/8 pt-4" />
                  )}
                  {showTranslit && ayah.transliteration && (
                    <p
                      style={{ lineHeight: enLineHeight }}
                      className="text-sm italic opacity-75 pb-3"
                    >
                      {ayah.transliteration}
                    </p>
                  )}

                  {/* Bangla translation (অর্থ) with exact inline clickable footnote circles */}
                  {showBangla && (() => {
                    const tv = getTafhimEntryForAyah(ayah.numberInSurah);
                    const inlineNote = activeInlineNote[ayah.numberInSurah];
                    if (tv && tv.segments.length > 0) {
                      return (
                        <div className="pb-3">
                          <div
                            style={{
                              fontFamily: banglaFontStack,
                              fontSize: `${readingPrefs.banglaSize}px`,
                              lineHeight: bnLineHeight,
                            }}
                            className={dark ? 'text-emerald-50/92' : 'text-[#052e24]'}
                          >
                            {tv.segments.map((seg, idx) => {
                              const txt = cleanTranslationSegment(seg[1]);
                              const marker = String(seg[2] || '').trim();
                              const html = String(seg[3] || '').trim();
                              const hasNote = Boolean(marker && html);
                              const isActive =
                                !!inlineNote &&
                                inlineNote.marker === marker &&
                                inlineNote.html === html;
                              return (
                                <React.Fragment key={`${ayah.numberInSurah}-s-${idx}`}>
                                  <span>{txt}</span>
                                  {hasNote && (
                                    <button
                                      type="button"
                                      title={`টীকা ${marker}`}
                                      onClick={() =>
                                        handleFootnoteClick(ayah.numberInSurah, {
                                          marker,
                                          clauseText: txt,
                                          html,
                                        })
                                      }
                                      className={`tafhim-badge border ${
                                        isActive
                                          ? 'bg-[#101b17] border-[#052e24] text-[#f0d99a]'
                                          : dark
                                          ? 'bg-[#d6b36a]/15 border-[#d6b36a]/60 text-[#f0d99a]'
                                          : 'bg-[#f8f3e4] border-[#c9a227] text-[#6d570f]'
                                      }`}
                                    >
                                      {marker}
                                    </button>
                                  )}
                                  {idx < tv.segments.length - 1 ? ' ' : ''}
                                </React.Fragment>
                              );
                            })}
                          </div>

                          {/* Inline Tafhimul Quran Note Panel directly below the translation */}
                          {noteStyle === 'inline' && inlineNote && (
                            <div
                              className={`mt-3.5 rounded-xl border p-4 sm:p-5 ${
                                dark
                                  ? 'bg-[#080f0d] border-[#d6b36a]/25'
                                  : 'bg-[#f0eee8] border-[#d8d2c3]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-current/10">
                                <span className="font-semibold text-sm font-bengali">
                                  তাফহীম টীকা {inlineNote.marker}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveInlineNote((prev) => {
                                      const copy = { ...prev };
                                      delete copy[ayah.numberInSurah];
                                      return copy;
                                    })
                                  }
                                  className="text-xs opacity-70 hover:opacity-100 cursor-pointer font-bengali px-2 py-1 rounded-lg hover:bg-black/5"
                                >
                                  বন্ধ করুন
                                </button>
                              </div>
                              <TafhimCommentary
                                html={inlineNote.html}
                                fontFamily={banglaFontStack}
                                fontSize={Math.max(14, readingPrefs.banglaSize - 2)}
                                textColor={dark ? '#e6efe9' : '#1e2b27'}
                                headingColor={dark ? '#f0d99a' : '#0b4635'}
                              />
                            </div>
                          )}
                        </div>
                      );
                    }
                    return ayah.bangla ? (
                      <p
                        style={{
                          fontFamily: banglaFontStack,
                          fontSize: `${readingPrefs.banglaSize}px`,
                          lineHeight: bnLineHeight,
                        }}
                        className={`pb-3 ${dark ? 'text-emerald-50/90' : 'text-[#052e24]'}`}
                      >
                        {ayah.bangla}
                      </p>
                    ) : null;
                  })()}

                  {/* English translation */}
                  {showEnglish && ayah.english && (
                    <p
                      style={{
                        fontSize: `${readingPrefs.englishSize}px`,
                        lineHeight: enLineHeight,
                      }}
                      className={dark ? 'text-[#a8b3aa]' : 'text-[#052e24]/80'}
                    >
                      {ayah.english}
                    </p>
                  )}
                </article>
              );
            })}

            {/* Surah Prev/Next Footer */}
            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                disabled={!prevSurah}
                onClick={() => prevSurah && onSelectSurah(prevSurah)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition disabled:opacity-35 cursor-pointer ${cardClass}`}
              >
                <ChevronLeft className="w-4 h-4" />
                {prevSurah ? `${prevSurah.number}. ${prevSurah.englishName}` : uiLang === 'bn' ? 'পূর্ববর্তী' : 'Previous'}
              </button>

              <button
                type="button"
                disabled={!nextSurah}
                onClick={() => nextSurah && onSelectSurah(nextSurah)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition disabled:opacity-35 cursor-pointer ${cardClass}`}
              >
                {nextSurah ? `${nextSurah.number}. ${nextSurah.englishName}` : uiLang === 'bn' ? 'পরবর্তী' : 'Next'}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        </div>
      </section>

      {/* Popup Tafhim Note Modal when noteStyle = 'popup' */}
      {popupNote && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setPopupNote(null)}
          />
          <div
            className={`relative z-10 w-full max-w-xl max-h-[86dvh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${cardClass}`}
          >
            <div className="bg-[#052e24] text-[#f0d99a] px-5 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <h3 className="font-bold text-base font-bengali">
                তাফহীম টীকা {toBnDigits(popupNote.marker)}
              </h3>
              <button
                type="button"
                onClick={() => setPopupNote(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="Close note"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 font-bengali">
              {popupNote.clauseText && (
                <div
                  className={`rounded-lg border-l-2 border-[#d6b36a] pl-4 pr-3 py-2 italic text-[15px] ${
                    dark ? 'bg-[#080f0d]' : 'bg-[#f8f6f0]'
                  }`}
                >
                  “{popupNote.clauseText}”
                </div>
              )}
              <TafhimCommentary
                html={popupNote.html}
                fontFamily={banglaFontStack}
                fontSize={Math.max(14, readingPrefs.banglaSize - 2)}
                textColor={dark ? '#f5f2ea' : '#052e24'}
                headingColor={dark ? '#f0d99a' : '#0b4635'}
              />
            </div>
          </div>
        </div>
      )}
      {/* Word-by-Word Learning Detail Modal */}
      {selectedWordModal &&
        selectedSurah &&
        wbwData?.verses[selectedWordModal.ayahNumber] && (
          <WordDetailModal
            uiLang={uiLang}
            dark={dark}
            surahNumber={selectedSurah.number}
            surahName={selectedSurah.englishName}
            ayahNumber={selectedWordModal.ayahNumber}
            words={wbwData.verses[selectedWordModal.ayahNumber]}
            selectedIndex={selectedWordModal.wordIndex}
            arabicFontStack={arabicFontStack}
            banglaFontStack={banglaFontStack}
            onSelectIndex={(idx) =>
              setSelectedWordModal((prev) =>
                prev ? { ...prev, wordIndex: idx } : prev
              )
            }
            onClose={() => setSelectedWordModal(null)}
          />
        )}
    </div>
  );
}
