import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Globe,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Type,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { registerBackHandler } from '../lib/backNavigation';
import { getSurahBnMeaning, getSurahBnName } from '../lib/quranMeta';
import {
  ALL_TAFSIR_LANGS,
  fetchAyahTafsir,
  getDefaultTafsirSourceId,
  getTafsirSourceMeta,
  getTafsirSourcesByLang,
  loadSelectedTafsirSourceId,
  saveSelectedTafsirSourceId,
  stripHtmlToPlainText,
  TAFSIR_LANG_META,
  type TafsirEntryResult,
  type TafsirLang,
} from '../lib/tafsirApi';
import {
  getTafhimSurahVerses,
  hasTafhimCommentary,
  loadTafhimDataset,
  toBnDigits,
  type TafhimDataset,
} from '../lib/tafhimData';
import type { AyahItem, SurahSummary } from '../types';
import { TafhimArabicText } from './TafhimArabicText';
import { TafhimCommentary } from './TafhimCommentary';

export interface TafsirReaderViewProps {
  dark: boolean;
  surah: SurahSummary;
  ayahs: AyahItem[];
  initialAyahNumber: number;
  initialLang?: TafsirLang;
  initialSourceId?: string;
  arabicFontStack: string;
  banglaFontStack: string;
  defaultArabicSize: number;
  defaultTextSize: number;
  tajweed?: boolean;
  tafhimDataset?: TafhimDataset | null;
  bookmarkedKeys: Set<string>;
  onToggleBookmark: (surah: SurahSummary, ayah: AyahItem) => void;
  onChangeAyah?: (ayahNumber: number) => void;
  onSelectSourceId?: (lang: TafsirLang, sourceId: string) => void;
  onOpenOfflineCenter?: () => void;
  onClose: () => void;
}

function buildOfflineTafhimEntry(
  dataset: TafhimDataset,
  surahNumber: number,
  ayahNumber: number
): TafsirEntryResult {
  const meta = getTafsirSourceMeta('bn-tafhim');
  let segments: Array<[number, string, string, string]> = [];

  if (surahNumber === 1) {
    if (ayahNumber === 1) {
      segments = [[1, dataset.bism[1], dataset.bism[2] || '*', dataset.bism[3]]];
    } else {
      const ch1Verses = getTafhimSurahVerses(dataset, 1);
      if (ayahNumber >= 2 && ayahNumber <= 6) {
        const v = ch1Verses.find((x) => x.n === ayahNumber - 1);
        segments = v ? dataset.expl[String(v.i)] ?? [] : [];
      } else if (ayahNumber === 7) {
        const v6 = ch1Verses.find((x) => x.n === 6);
        const v7 = ch1Verses.find((x) => x.n === 7);
        segments = [
          ...(v6 ? dataset.expl[String(v6.i)] ?? [] : []),
          ...(v7 ? dataset.expl[String(v7.i)] ?? [] : []),
        ];
      }
    }
  } else {
    const verses = getTafhimSurahVerses(dataset, surahNumber);
    const tv = verses.find((v) => v.n === ayahNumber);
    segments = tv ? dataset.expl[String(tv.i)] ?? [] : [];
  }

  const notedSegs = segments.filter((s) => hasTafhimCommentary(s[3]));
  const combinedHtml = notedSegs
    .map((s) => {
      const m = String(s[2] || '').trim();
      const h = String(s[3] || '').trim();
      return m ? `<h3>টীকা ${m}</h3>${h}` : h;
    })
    .join('');
  const plainText = stripHtmlToPlainText(combinedHtml);
  return {
    sourceId: 'bn-tafhim',
    lang: 'bn',
    surahNumber,
    ayahNumber,
    startAyah: ayahNumber,
    endAyah: ayahNumber,
    verseRangeLabel: `${surahNumber}:${ayahNumber}`,
    html: combinedHtml,
    plainText,
    bookName: meta?.name || 'তাফহীমুল কুরআন (অফলাইন)',
    author: meta?.author || "সাইয়েদ আবুল আ'লা মওদুদী",
    provider: meta?.provider || 'অফলাইন ডাটাবেস (Tafhimul Quran)',
    status: plainText.length > 0 ? 'ok' : 'unavailable',
    fromOffline: true,
  };
}

export function TafsirReaderView({
  dark,
  surah,
  ayahs,
  initialAyahNumber,
  initialLang,
  initialSourceId,
  arabicFontStack,
  banglaFontStack,
  defaultArabicSize,
  defaultTextSize,
  tajweed = false,
  tafhimDataset,
  bookmarkedKeys,
  onToggleBookmark,
  onChangeAyah,
  onSelectSourceId,
  onOpenOfflineCenter,
  onClose,
}: TafsirReaderViewProps) {
  const { lang: uiLang, toggleLang, t, formatDigits } = useI18n();
  const isBnUi = uiLang === 'bn';

  const [currentAyahNum, setCurrentAyahNum] = useState<number>(() =>
    Math.min(surah.numberOfAyahs, Math.max(1, initialAyahNumber))
  );

  // Sync default Tafsir language with initialLang or active UI language
  const [tafsirLang, setTafsirLang] = useState<TafsirLang>(
    () => initialLang ?? (uiLang === 'en' ? 'en' : 'bn')
  );
  const [sourceId, setSourceId] = useState<string>(() => {
    const startLang = initialLang ?? (uiLang === 'en' ? 'en' : 'bn');
    if (initialSourceId && getTafsirSourceMeta(initialSourceId)?.lang === startLang) {
      return initialSourceId;
    }
    return loadSelectedTafsirSourceId(startLang);
  });

  // Independent reading sizes
  const [arSize, setArSize] = useState<number>(() =>
    Math.min(44, Math.max(24, defaultArabicSize))
  );
  const [bodySize, setBodySize] = useState<number>(() =>
    Math.min(26, Math.max(14, defaultTextSize))
  );
  const [showBothTrans, setShowBothTrans] = useState(false);
  const [fontPopoverOpen, setFontPopoverOpen] = useState(false);

  // Data state
  const [localTafhim, setLocalTafhim] = useState<TafhimDataset | null>(tafhimDataset ?? null);
  const [entry, setEntry] = useState<TafsirEntryResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Feedback state
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fontMenuRef = useRef<HTMLDivElement | null>(null);
  const prevUiLangRef = useRef(uiLang);

  // Register Android hardware back button
  useEffect(() => {
    return registerBackHandler(() => {
      if (fontPopoverOpen) {
        setFontPopoverOpen(false);
        return true;
      }
      onClose();
      return true;
    }, 30);
  }, [fontPopoverOpen, onClose]);

  // Close font popover on outside click
  useEffect(() => {
    if (!fontPopoverOpen) return;
    const handlePointer = (e: MouseEvent) => {
      if (fontMenuRef.current && !fontMenuRef.current.contains(e.target as Node)) {
        setFontPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    return () => document.removeEventListener('mousedown', handlePointer);
  }, [fontPopoverOpen]);

  // Sync Tafsir book language gracefully when the user flips the global BN/EN toggle
  useEffect(() => {
    if (prevUiLangRef.current === uiLang) return;
    prevUiLangRef.current = uiLang;
    if (tafsirLang === 'bn' || tafsirLang === 'en') {
      const nextLang: TafsirLang = uiLang === 'en' ? 'en' : 'bn';
      const nextSource = loadSelectedTafsirSourceId(nextLang);
      setTafsirLang(nextLang);
      setSourceId(nextSource);
    }
  }, [uiLang, tafsirLang]);

  // Lock body scroll while full-screen reader is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Keep parent synced when changing ayah
  const goToAyah = useCallback(
    (nextNum: number) => {
      const clamped = Math.min(surah.numberOfAyahs, Math.max(1, nextNum));
      if (clamped === currentAyahNum) return;
      setCurrentAyahNum(clamped);
      onChangeAyah?.(clamped);
      scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentAyahNum, surah.numberOfAyahs, onChangeAyah]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (fontPopoverOpen) setFontPopoverOpen(false);
        else onClose();
      } else if (e.key === 'ArrowRight') {
        goToAyah(currentAyahNum + 1);
      } else if (e.key === 'ArrowLeft') {
        goToAyah(currentAyahNum - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentAyahNum, fontPopoverOpen, goToAyah, onClose]);

  // Fetch Tafsir entry whenever source/surah/ayah changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const load = async () => {
      try {
        if (sourceId === 'bn-tafhim') {
          let ds = localTafhim ?? tafhimDataset ?? null;
          if (!ds) {
            ds = await loadTafhimDataset();
            if (active) setLocalTafhim(ds);
          }
          if (!active) return;
          const result = buildOfflineTafhimEntry(ds, surah.number, currentAyahNum);
          setEntry(result);
          setLoading(false);
          return;
        }
        const res = await fetchAyahTafsir(sourceId, surah.number, currentAyahNum);
        if (!active) return;
        setEntry(res);
      } catch (err) {
        if (!active) return;
        setEntry(null);
        setError(err instanceof Error ? err.message : 'load_error');
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [sourceId, surah.number, currentAyahNum, localTafhim, tafhimDataset, reloadNonce]);

  const sourcesForLang = useMemo(() => getTafsirSourcesByLang(tafsirLang), [tafsirLang]);
  const activeSourceMeta = useMemo(
    () => getTafsirSourceMeta(sourceId) ?? sourcesForLang[0],
    [sourceId, sourcesForLang]
  );

  const handleSelectTafsirLang = (nextLang: TafsirLang) => {
    setTafsirLang(nextLang);
    const nextId = loadSelectedTafsirSourceId(nextLang) || getDefaultTafsirSourceId(nextLang);
    setSourceId(nextId);
    onSelectSourceId?.(nextLang, nextId);
  };

  const handleSelectSource = (nextId: string) => {
    const meta = getTafsirSourceMeta(nextId);
    if (!meta) return;
    setTafsirLang(meta.lang);
    setSourceId(nextId);
    saveSelectedTafsirSourceId(meta.lang, nextId);
    onSelectSourceId?.(meta.lang, nextId);
  };

  const rangeStart = Math.max(1, entry?.startAyah ?? currentAyahNum);
  const rangeEnd = Math.min(surah.numberOfAyahs, Math.max(rangeStart, entry?.endAyah ?? currentAyahNum));
  const isMultiAyah = rangeEnd > rangeStart;

  const coveredAyahs = useMemo(() => {
    const list = ayahs.filter((a) => a.numberInSurah >= rangeStart && a.numberInSurah <= rangeEnd);
    if (list.length > 0) return list;
    const single = ayahs.find((a) => a.numberInSurah === currentAyahNum);
    return single ? [single] : [];
  }, [ayahs, rangeStart, rangeEnd, currentAyahNum]);

  const currentAyahObj = useMemo(
    () => ayahs.find((a) => a.numberInSurah === currentAyahNum) ?? coveredAyahs[0],
    [ayahs, currentAyahNum, coveredAyahs]
  );

  const isBookmarked = bookmarkedKeys.has(`${surah.number}:${currentAyahNum}`);
  const surahTitle = isBnUi ? getSurahBnName(surah.number, surah.englishName) : surah.englishName;
  const surahMeaning = isBnUi
    ? getSurahBnMeaning(surah.number, surah.englishNameTranslation)
    : surah.englishNameTranslation;
  const revLabel =
    surah.revelationType === 'Meccan' ? t('tafsirReader.makki') : t('tafsirReader.madani');

  const rawRangeLabel =
    entry?.verseRangeLabel ||
    (isMultiAyah ? `${surah.number}:${rangeStart}–${rangeEnd}` : `${surah.number}:${currentAyahNum}`);
  const displayRange = isBnUi ? toBnDigits(rawRangeLabel) : rawRangeLabel;
  const isTafsirRtl = TAFSIR_LANG_META[tafsirLang].rtl;
  const tafsirFontFamily =
    tafsirLang === 'bn'
      ? banglaFontStack
      : tafsirLang === 'ar' || tafsirLang === 'ur'
      ? arabicFontStack
      : 'var(--font-sans)';
  const effectiveBodyFontSize =
    tafsirLang === 'ar' ? Math.max(18, bodySize + 3) : tafsirLang === 'ur' ? Math.max(17, bodySize + 2) : bodySize;

  const buildFullShareText = () => {
    const verseBlock = coveredAyahs
      .map((a) => {
        const trans = isBnUi ? a.bangla : a.english || a.bangla;
        return `[${surah.number}:${a.numberInSurah}]\n${a.arabic}\n${trans}`;
      })
      .join('\n\n');
    const bookLabel = entry?.bookName || activeSourceMeta?.name || '';
    const authorLabel = entry?.author || activeSourceMeta?.author || '';
    const providerLabel = entry?.provider || activeSourceMeta?.provider || '';
    const tafsirText = entry?.plainText || '';
    return [
      `${surahTitle} (${displayRange}) — ${bookLabel}`,
      authorLabel ? `${t('tafsirReader.author')}: ${authorLabel}` : '',
      '',
      verseBlock,
      '',
      tafsirText,
      '',
      providerLabel ? `${t('tafsirReader.source')}: ${providerLabel}` : '',
    ]
      .filter((line) => line !== undefined)
      .join('\n')
      .trim();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildFullShareText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShare = async () => {
    const text = buildFullShareText();
    const title = `${surahTitle} (${displayRange}) — ${entry?.bookName || activeSourceMeta?.name || ''}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        setShared(true);
        window.setTimeout(() => setShared(false), 1800);
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    await handleCopy();
    setShared(true);
    window.setTimeout(() => setShared(false), 1800);
  };

  // Surface tokens — Archival Ivory / Emerald / Gold & Obsidian Emerald Dark
  const shellBg = dark
    ? 'bg-[#080f0d] text-[#f4efe4]'
    : 'bg-[#fbf9f5] text-[#052e24]';
  const barBg = dark
    ? 'bg-[#0b1612]/95 border-[#d6b36a]/20'
    : 'bg-[#fbf9f5]/95 border-[#052e24]/10';
  const subtleDivider = dark ? 'border-white/10' : 'border-[#052e24]/10';
  const verseSurface = dark
    ? 'bg-[#0e1a16] border-[#d6b36a]/20'
    : 'bg-[#f4efe4]/65 border-[#d8cfb9]';
  const controlSurface = dark
    ? 'bg-[#101e19] border-white/15 text-[#f4efe4] hover:border-[#d6b36a]/50'
    : 'bg-white border-[#052e24]/15 text-[#052e24] hover:border-[#052e24]/35';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${surahTitle} — ${t('tafsirReader.title')}`}
      className={`fixed inset-0 z-50 flex flex-col ${shellBg} overflow-hidden`}
    >
      {/* Top Sticky Editorial Bar */}
      <header
        className={`shrink-0 border-b backdrop-blur-md pt-[env(safe-area-inset-top)] ${barBg}`}
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Left: Back + Surah/Ayah Selector */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label={t('tafsirReader.backToQuran')}
              className={`min-h-[40px] min-w-[40px] px-2 sm:px-3 rounded-xl inline-flex items-center gap-1.5 text-sm font-semibold transition cursor-pointer shrink-0 ${
                dark ? 'hover:bg-white/10 text-[#f0d99a]' : 'hover:bg-[#052e24]/8 text-[#052e24]'
              }`}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline font-bengali whitespace-nowrap">
                {t('tafsirReader.backToQuran')}
              </span>
            </button>

            <div className={`h-5 w-px shrink-0 ${dark ? 'bg-white/15' : 'bg-[#052e24]/15'}`} />

            <div className="min-w-0 flex items-center gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate font-bengali">
                  {surahTitle}
                </p>
                <p className="text-[11px] opacity-65 leading-tight truncate font-bengali tabular-nums">
                  {t('tafsirReader.ayahRange', { range: displayRange })}
                </p>
              </div>
              <select
                value={currentAyahNum}
                onChange={(e) => goToAyah(Number(e.target.value))}
                aria-label={t('tafsirReader.selectAyah')}
                className={`hidden sm:block h-9 rounded-lg border px-2 text-xs font-semibold tabular-nums outline-none cursor-pointer font-bengali ${controlSurface}`}
              >
                {Array.from({ length: surah.numberOfAyahs }, (_, idx) => idx + 1).map((num) => (
                  <option key={num} value={num}>
                    {isBnUi ? `আয়াত ${toBnDigits(num)}` : `Ayah ${num}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right: Language toggle, Font size, Bookmark, Copy, Share */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={isBnUi ? 'Switch language to English' : 'বাংলা ভাষায় পরিবর্তন করুন'}
              title={isBnUi ? 'English' : 'বাংলা'}
              className={`min-h-[40px] px-2.5 rounded-lg border inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap cursor-pointer transition ${controlSurface}`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0 opacity-75" />
              <span className="font-bengali">{isBnUi ? 'EN' : 'বাংলা'}</span>
            </button>

            <div className="relative" ref={fontMenuRef}>
              <button
                type="button"
                onClick={() => setFontPopoverOpen((v) => !v)}
                aria-expanded={fontPopoverOpen}
                aria-label={t('tafsirReader.fontControls')}
                title={t('tafsirReader.fontControls')}
                className={`min-h-[40px] min-w-[40px] px-2 rounded-lg border inline-flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition ${controlSurface}`}
              >
                <Type className="w-4 h-4" />
              </button>

              {fontPopoverOpen && (
                <div
                  className={`absolute right-0 mt-2 w-64 rounded-2xl border p-4 shadow-2xl z-40 space-y-4 ${
                    dark
                      ? 'bg-[#0e1b16] border-[#d6b36a]/30 text-[#f4efe4]'
                      : 'bg-[#fbf9f5] border-[#052e24]/15 text-[#052e24]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider opacity-70 font-bengali">
                      {t('tafsirReader.fontControls')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setArSize(Math.min(44, Math.max(24, defaultArabicSize)));
                        setBodySize(Math.min(26, Math.max(14, defaultTextSize)));
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-75 hover:opacity-100 cursor-pointer font-bengali"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {t('tafsirReader.resetFont')}
                    </button>
                  </div>

                  {/* Arabic size */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bengali">
                      <span>{t('tafsirReader.arabicSize')}</span>
                      <span className="tabular-nums font-bold">{formatDigits(arSize)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setArSize((s) => Math.max(22, s - 2))}
                        aria-label="Decrease Arabic font size"
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${controlSurface}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex-1 h-1.5 rounded-full bg-current/10 overflow-hidden">
                        <div
                          className="h-full bg-[#b88f37] dark:bg-[#d6b36a]"
                          style={{ width: `${((arSize - 22) / 26) * 100}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setArSize((s) => Math.min(48, s + 2))}
                        aria-label="Increase Arabic font size"
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${controlSurface}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Tafsir / Translation size */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bengali">
                      <span>{t('tafsirReader.tafsirSize')}</span>
                      <span className="tabular-nums font-bold">{formatDigits(bodySize)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBodySize((s) => Math.max(13, s - 1))}
                        aria-label="Decrease Tafsir font size"
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${controlSurface}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex-1 h-1.5 rounded-full bg-current/10 overflow-hidden">
                        <div
                          className="h-full bg-[#0b4635] dark:bg-[#d6b36a]"
                          style={{ width: `${((bodySize - 13) / 15) * 100}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setBodySize((s) => Math.min(28, s + 1))}
                        aria-label="Increase Tafsir font size"
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer ${controlSurface}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Bilingual translation toggle */}
                  <label className={`flex items-center justify-between gap-2 pt-2 border-t ${subtleDivider} text-xs cursor-pointer font-bengali`}>
                    <span>{t('tafsirReader.showBothTranslations')}</span>
                    <input
                      type="checkbox"
                      checked={showBothTrans}
                      onChange={(e) => setShowBothTrans(e.target.checked)}
                      className="w-4 h-4 accent-[#0b4635] dark:accent-[#d6b36a] cursor-pointer"
                    />
                  </label>
                </div>
              )}
            </div>

            {currentAyahObj && (
              <button
                type="button"
                onClick={() => onToggleBookmark(surah, currentAyahObj)}
                aria-label={isBookmarked ? t('tafsirReader.bookmarked') : t('tafsirReader.bookmark')}
                title={isBookmarked ? t('tafsirReader.bookmarked') : t('tafsirReader.bookmark')}
                className={`min-h-[40px] min-w-[40px] rounded-lg border flex items-center justify-center transition cursor-pointer ${
                  isBookmarked
                    ? dark
                      ? 'bg-[#d6b36a]/20 border-[#d6b36a]/50 text-[#f0d99a]'
                      : 'bg-[#052e24] border-[#052e24] text-[#f0d99a]'
                    : controlSurface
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
              disabled={!entry?.plainText || loading}
              onClick={handleCopy}
              aria-label={copied ? t('tafsirReader.copied') : t('tafsirReader.copy')}
              title={copied ? t('tafsirReader.copied') : t('tafsirReader.copy')}
              className={`flex min-h-[40px] min-w-[40px] rounded-lg border items-center justify-center transition cursor-pointer disabled:opacity-35 ${controlSurface}`}
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              type="button"
              disabled={!entry?.plainText || loading}
              onClick={handleShare}
              aria-label={shared ? t('tafsirReader.shared') : t('tafsirReader.share')}
              title={shared ? t('tafsirReader.shared') : t('tafsirReader.share')}
              className={`min-h-[40px] min-w-[40px] rounded-lg border flex items-center justify-center transition cursor-pointer disabled:opacity-35 ${controlSurface}`}
            >
              {shared ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Sub-bar: Language Filter & Tafsir Book Selector */}
        <div className={`border-t ${subtleDivider}`}>
          <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            {/* Language switcher strip */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
              {ALL_TAFSIR_LANGS.map((lc) => {
                const active = tafsirLang === lc;
                return (
                  <button
                    key={lc}
                    type="button"
                    onClick={() => handleSelectTafsirLang(lc)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                      active
                        ? dark
                          ? 'bg-[#d6b36a] text-[#052e24]'
                          : 'bg-[#052e24] text-[#f0d99a]'
                        : dark
                        ? 'text-[#f4efe4]/70 hover:bg-white/8 hover:text-[#f4efe4]'
                        : 'text-[#052e24]/70 hover:bg-[#052e24]/8 hover:text-[#052e24]'
                    }`}
                  >
                    {TAFSIR_LANG_META[lc].badge}
                  </button>
                );
              })}
            </div>

            {/* Book selector dropdown */}
            <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-none sm:max-w-[360px]">
              <BookOpen className="w-4 h-4 opacity-60 shrink-0 hidden sm:block" />
              <select
                value={sourceId}
                onChange={(e) => handleSelectSource(e.target.value)}
                aria-label={t('tafsirReader.selectBook')}
                className={`w-full sm:w-auto sm:min-w-[230px] max-w-full h-9 rounded-lg border px-2.5 text-xs sm:text-[13px] font-semibold outline-none cursor-pointer font-bengali ${controlSurface}`}
              >
                {sourcesForLang.map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Scrollable Archival Reading Body */}
      <main
        ref={scrollRef}
        className="flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-[780px] mx-auto px-4 sm:px-7 py-7 sm:py-10 space-y-8">
          {/* Surah Editorial Heading */}
          <div className={`pb-6 border-b ${subtleDivider} text-center space-y-2`}>
            <p
              dir="rtl"
              lang="ar"
              style={{ fontFamily: arabicFontStack }}
              className={`text-2xl sm:text-3xl leading-relaxed ${
                dark ? 'text-[#f0d99a]' : 'text-[#0b4635]'
              }`}
            >
              {surah.name}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight font-bengali">
              {surahTitle}
            </h1>
            <p className="text-xs sm:text-sm opacity-70 font-bengali tabular-nums">
              {surahMeaning} · {revLabel} ·{' '}
              {t('tafsirReader.ayahsCount', { count: formatDigits(surah.numberOfAyahs) })} ·{' '}
              {t('tafsirReader.ayahRange', { range: displayRange })}
            </p>

            {/* Mobile Ayah selector */}
            <div className="pt-2 sm:hidden flex justify-center">
              <select
                value={currentAyahNum}
                onChange={(e) => goToAyah(Number(e.target.value))}
                aria-label={t('tafsirReader.selectAyah')}
                className={`h-10 rounded-xl border px-3 text-xs font-semibold tabular-nums outline-none font-bengali ${controlSurface}`}
              >
                {Array.from({ length: surah.numberOfAyahs }, (_, idx) => idx + 1).map((num) => (
                  <option key={num} value={num}>
                    {isBnUi ? `আয়াত ${toBnDigits(num)} নির্বাচন করুন` : `Jump to Ayah ${num}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Multi-ayah commentary notice */}
          {isMultiAyah && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs sm:text-[13px] leading-relaxed font-bengali text-center ${
                dark
                  ? 'border-[#d6b36a]/30 bg-[#d6b36a]/[0.07] text-[#f0d99a]'
                  : 'border-[#b88f37]/30 bg-[#f5efe0] text-[#5e4710]'
              }`}
            >
              {t('tafsirReader.multiAyahNotice', {
                surah: surahTitle,
                range: displayRange,
              })}
            </div>
          )}

          {/* Original Arabic Ayah(s) + Translation Showcase */}
          <section
            aria-label={isBnUi ? 'আয়াত ও অনুবাদ' : 'Quranic Verse and Translation'}
            className={`rounded-2xl border p-5 sm:p-7 space-y-6 ${verseSurface}`}
          >
            {coveredAyahs.map((ayah, idx) => {
              const isFocus = ayah.numberInSurah === currentAyahNum;
              const numLabel = `${surah.number}:${ayah.numberInSurah}`;
              return (
                <div
                  key={ayah.number}
                  className={`${idx > 0 ? `pt-6 border-t ${subtleDivider}` : ''} space-y-4`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => goToAyah(ayah.numberInSurah)}
                      className={`text-xs font-bold tabular-nums font-bengali transition cursor-pointer ${
                        isFocus
                          ? dark
                            ? 'text-[#f0d99a]'
                            : 'text-[#0b4635]'
                          : 'opacity-60 hover:opacity-100'
                      }`}
                    >
                      {isBnUi ? toBnDigits(numLabel) : numLabel}
                    </button>
                    <span className="text-[11px] opacity-55 font-bengali tabular-nums">
                      {isBnUi
                        ? `পারা ${toBnDigits(ayah.juz)} · পৃষ্ঠা ${toBnDigits(ayah.page)}`
                        : `Juz ${ayah.juz} · Page ${ayah.page}`}
                    </span>
                  </div>

                  {/* Original Unchanged Quranic Arabic */}
                  <div dir="rtl" lang="ar" className="text-right">
                    <TafhimArabicText
                      text={ayah.arabic}
                      tajweed={tajweed}
                      isDark={dark}
                      fontFamily={arabicFontStack}
                      fontSize={arSize}
                      lineHeight={2.05}
                      color={dark ? '#f5f0e6' : '#052e24'}
                      align="right"
                    />
                  </div>

                  {/* Translation(s) */}
                  <div
                    className="space-y-2.5 leading-[1.8]"
                    style={{
                      fontSize: `${Math.max(14, bodySize - 1)}px`,
                    }}
                  >
                    {(isBnUi || showBothTrans) && ayah.bangla && (
                      <div className="space-y-0.5">
                        {showBothTrans && (
                          <p className="text-[10px] font-bold uppercase tracking-wider opacity-55 font-bengali">
                            {t('tafsirReader.translationBn')}
                          </p>
                        )}
                        <p className="font-bengali opacity-90">{ayah.bangla}</p>
                      </div>
                    )}

                    {(!isBnUi || showBothTrans) && ayah.english && (
                      <div className="space-y-0.5">
                        {showBothTrans && (
                          <p className="text-[10px] font-bold uppercase tracking-wider opacity-55">
                            {t('tafsirReader.translationEn')}
                          </p>
                        )}
                        <p className="opacity-85">{ayah.english}</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Editorial Tafsir Section */}
          <section
            aria-label={activeSourceMeta?.name || t('tafsirReader.title')}
            className="space-y-5"
          >
            {/* Book title & scholarly attribution */}
            <div className={`pb-4 border-b ${subtleDivider} space-y-1.5`}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-wider">
                <span className={dark ? 'text-[#f0d99a]' : 'text-[#8a6a1f]'}>
                  {TAFSIR_LANG_META[tafsirLang].nativeLabel}
                </span>
                <span className="opacity-35">·</span>
                <span className="tabular-nums opacity-70">{displayRange}</span>
                {(sourceId === 'bn-tafhim' || entry?.fromOffline) && (
                  <>
                    <span className="opacity-35">·</span>
                    <span className="text-emerald-700 dark:text-emerald-300 font-bengali normal-case">
                      {t('tafsirReader.offlineReady')}
                    </span>
                  </>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-bold leading-snug font-bengali">
                {entry?.bookName || activeSourceMeta?.name}
              </h2>

              <p className="text-xs sm:text-sm opacity-70 font-bengali">
                {entry?.author || activeSourceMeta?.author}
              </p>
            </div>

            {/* Loading */}
            {loading && (
              <div className="py-16 flex flex-col items-center justify-center gap-3 opacity-80">
                <Loader2 className="w-6 h-6 animate-spin text-[#b88f37] dark:text-[#d6b36a]" />
                <p className="text-sm font-bengali">{t('tafsirReader.loading')}</p>
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-2.5 text-sm">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <p className="font-bengali leading-relaxed">{t('tafsirReader.error')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer font-bengali"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('tafsirReader.retry')}
                </button>
              </div>
            )}

            {/* Unavailable for selected source */}
            {!loading && !error && entry?.status === 'unavailable' && (
              <div className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${verseSurface}`}>
                <p className="text-sm leading-relaxed opacity-85 font-bengali">
                  {t('tafsirReader.unavailable')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {sourcesForLang
                    .filter((s) => s.id !== sourceId)
                    .slice(0, 4)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSource(s.id)}
                        className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer font-bengali transition ${controlSurface}`}
                      >
                        <BookOpen className="w-3.5 h-3.5 opacity-70" />
                        <span>{s.shortName}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Authentic Commentary Content */}
            {!loading && !error && entry?.status === 'ok' && entry.html && (
              <article
                dir={isTafsirRtl ? 'rtl' : 'ltr'}
                lang={tafsirLang}
                className="pt-1"
              >
                <TafhimCommentary
                  html={entry.html}
                  fontFamily={tafsirFontFamily}
                  fontSize={effectiveBodyFontSize}
                  textColor={dark ? '#e8ede9' : '#1b2824'}
                  headingColor={dark ? '#f0d99a' : '#0b4635'}
                />
              </article>
            )}

            {/* Scholarly Attribution Footer */}
            <footer
              className={`pt-5 mt-8 border-t ${subtleDivider} flex flex-wrap items-center justify-between gap-3 text-xs opacity-75 font-bengali`}
            >
              <span>
                {t('tafsirReader.source')}: {entry?.provider || activeSourceMeta?.provider}
              </span>
              {onOpenOfflineCenter && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOfflineCenter();
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0b4635] dark:text-[#f0d99a] underline underline-offset-4 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('tafsirReader.saveOffline')}
                </button>
              )}
            </footer>
          </section>

          {/* Bottom Previous / Next Ayah Navigation */}
          <nav
            aria-label={isBnUi ? 'আয়াত নেভিগেশন' : 'Ayah navigation'}
            className={`pt-6 border-t ${subtleDivider} flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3`}
          >
            <button
              type="button"
              disabled={currentAyahNum <= 1}
              onClick={() => goToAyah(currentAyahNum - 1)}
              className={`min-h-[48px] px-4 rounded-xl border inline-flex items-center justify-start gap-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed font-bengali ${controlSurface}`}
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <div className="text-left leading-tight">
                <span className="block text-[11px] opacity-60 font-normal">
                  {t('tafsirReader.prevAyah')}
                </span>
                <span className="tabular-nums">
                  {currentAyahNum > 1
                    ? `${formatDigits(surah.number)}:${formatDigits(currentAyahNum - 1)}`
                    : '—'}
                </span>
              </div>
            </button>

            {isMultiAyah && rangeEnd < surah.numberOfAyahs && (
              <button
                type="button"
                onClick={() => goToAyah(rangeEnd + 1)}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition cursor-pointer font-bengali ${
                  dark
                    ? 'bg-[#d6b36a]/15 text-[#f0d99a] hover:bg-[#d6b36a]/25'
                    : 'bg-[#052e24]/8 text-[#052e24] hover:bg-[#052e24]/15'
                }`}
              >
                {t('tafsirReader.nextGroup', {
                  num: `${formatDigits(surah.number)}:${formatDigits(rangeEnd + 1)}`,
                })}
              </button>
            )}

            <button
              type="button"
              disabled={currentAyahNum >= surah.numberOfAyahs}
              onClick={() => goToAyah(currentAyahNum + 1)}
              className={`min-h-[48px] px-4 rounded-xl border inline-flex items-center justify-end gap-2.5 text-sm font-semibold transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed font-bengali ${controlSurface}`}
            >
              <div className="text-right leading-tight">
                <span className="block text-[11px] opacity-60 font-normal">
                  {t('tafsirReader.nextAyah')}
                </span>
                <span className="tabular-nums">
                  {currentAyahNum < surah.numberOfAyahs
                    ? `${formatDigits(surah.number)}:${formatDigits(currentAyahNum + 1)}`
                    : '—'}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </nav>
        </div>
      </main>
    </div>
  );
}
