import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  HardDrive,
  Loader2,
  Pause,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearMushafOfflineCache,
  MUSHAF_TOTAL_PAGES,
  pauseMushafDownload,
  startOrResumeMushafDownload,
  useMushafDownloadState,
} from '../lib/mushafOffline';
import { getOfflineValue, setOfflineValue } from '../lib/offlineStore';
import {
  getSurahBnName,
  JUZ_LIST,
  normalizeDigits,
  SURAH_MUSHAF_START_PAGES,
  toArDigits,
  toBnDigits,
} from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { SurahSummary, UiLang } from '../types';

export type MushafScriptMode = 'noorani' | 'hafezi' | 'madani' | 'uthmani';

interface MushafPageAyah {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

interface MushafViewProps {
  uiLang: UiLang;
  initialMode: MushafScriptMode;
  initialPage?: number;
  surahs: SurahSummary[];
  onOpenSurahAyah: (surah: SurahSummary, ayahNumber: number) => void;
  onBack: () => void;
}

const pageMemCache = new Map<number, MushafPageAyah[]>();

export async function fetchMushafPage(page: number): Promise<MushafPageAyah[]> {
  const safePage = Math.min(604, Math.max(1, page));
  const mem = pageMemCache.get(safePage);
  if (mem) return mem;

  const idbHit = await getOfflineValue<MushafPageAyah[]>('quran_surahs', `mushaf:page:${safePage}`);
  if (idbHit && idbHit.length > 0) {
    pageMemCache.set(safePage, idbHit);
    return idbHit;
  }

  const res = await fetch(`https://api.alquran.cloud/v1/page/${safePage}/quran-uthmani`);
  if (!res.ok) throw new Error(`Mushaf page ${safePage} unavailable`);
  const json = (await res.json()) as {
    data?: { ayahs?: MushafPageAyah[] };
  };
  const ayahs = json.data?.ayahs ?? [];
  if (ayahs.length > 0) {
    pageMemCache.set(safePage, ayahs);
    void setOfflineValue('quran_surahs', `mushaf:page:${safePage}`, ayahs);
  }
  return ayahs;
}

export function MushafView({
  uiLang,
  initialMode,
  initialPage = 1,
  surahs,
  onOpenSurahAyah,
  onBack,
}: MushafViewProps) {
  const bn = uiLang === 'bn';
  const [mode, setMode] = useState<MushafScriptMode>(initialMode);
  const [page, setPage] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(`nq_mushaf_last_${initialMode}`) || initialPage);
      return saved >= 1 && saved <= 604 ? saved : 1;
    } catch {
      return initialPage;
    }
  });
  const [ayahs, setAyahs] = useState<MushafPageAyah[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [jumpInput, setJumpInput] = useState('');
  const [selectedAyah, setSelectedAyah] = useState<MushafPageAyah | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const ayahSheetRef = useRef<HTMLDivElement | null>(null);
  const closeAyahSheet = useCallback(() => setSelectedAyah(null), []);
  useDialogA11y(Boolean(selectedAyah), ayahSheetRef, closeAyahSheet);
  const [fontScale, setFontScale] = useState<number>(initialMode === 'noorani' ? 28 : 24);
  const [offlineBarOpen, setOfflineBarOpen] = useState(false);
  const mushafOffline = useMushafDownloadState();

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    try {
      localStorage.setItem(`nq_mushaf_last_${mode}`, String(page));
    } catch {
      // ignore
    }
  }, [mode, page]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchMushafPage(page)
      .then((list) => {
        if (active) setAyahs(list);
        // Quietly warm next & previous pages in background for instant swipe/tap
        if (page < 604) void fetchMushafPage(page + 1).catch(() => {});
        if (page > 1) void fetchMushafPage(page - 1).catch(() => {});
      })
      .catch(() => {
        if (active) {
          setError(
            bn
              ? 'এই পৃষ্ঠাটি লোড করা যায়নি। অনুগ্রহ করে ইন্টারনেট পরীক্ষা করুন।'
              : 'Could not load Mushaf page. Please check connection.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, bn, reloadNonce]);

  const pageMeta = useMemo(() => {
    if (ayahs.length === 0) return { juz: 1, surahNum: 1, surahName: '' };
    const first = ayahs[0];
    return {
      juz: first.juz,
      surahNum: first.surah.number,
      surahName: bn
        ? getSurahBnName(first.surah.number, first.surah.englishName)
        : first.surah.englishName,
    };
  }, [ayahs, bn]);

  // Group ayahs into Surah sections so Surah header banners render wherever a new Surah starts on the page
  const groupedSections = useMemo(() => {
    const out: Array<{ surah: MushafPageAyah['surah']; verses: MushafPageAyah[] }> = [];
    for (const a of ayahs) {
      const last = out[out.length - 1];
      if (!last || last.surah.number !== a.surah.number) {
        out.push({ surah: a.surah, verses: [a] });
      } else {
        last.verses.push(a);
      }
    }
    return out;
  }, [ayahs]);



  const scriptTitle =
    mode === 'noorani'
      ? bn
        ? 'নূরানী / কলকাতা প্রিন্ট'
        : 'Noorani / Kolkata Print'
      : mode === 'hafezi'
      ? bn
        ? '১৫ লাইন হাফেজী কুরআন'
        : '15-Line Hafezi Mushaf'
      : mode === 'madani'
      ? bn
        ? 'মাদানী মুসহাফ'
        : 'Madani Script'
      : bn
      ? 'উসমানী স্ক্রিপ্ট'
      : 'Uthmani Script';

  const arabicFontFamily =
    mode === 'noorani'
      ? '"Noto Naskh Arabic", "Amiri Quran", serif'
      : mode === 'hafezi'
      ? '"Scheherazade New", "Amiri Quran", serif'
      : '"Amiri Quran", "Scheherazade New", serif';

  return (
    <div className="max-w-3xl mx-auto pb-10 space-y-4">
      {/* Top Bar */}
      <div className="sticky top-0 z-10 -mx-3 px-3 py-2.5 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center justify-between gap-2 border-b border-[var(--nq-border)]/70">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label={bn ? 'ফিরে যান' : 'Back'}
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold font-bengali text-[var(--nq-text)] truncate">
              {scriptTitle}
            </h1>
            <p className="text-[11px] font-bengali text-[var(--nq-muted)] truncate">
              {bn
                ? `পৃষ্ঠা ${toBnDigits(page)} / ৬০৪ · পারা ${toBnDigits(pageMeta.juz)} · ${pageMeta.surahName}`
                : `Page ${page} / 604 · Juz ${pageMeta.juz} · ${pageMeta.surahName}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setFontScale((s) => Math.max(18, s - 2))}
            className="w-9 h-9 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold cursor-pointer"
            title={bn ? 'ফন্ট ছোট করুন' : 'Decrease font'}
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => setFontScale((s) => Math.min(38, s + 2))}
            className="w-9 h-9 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold cursor-pointer"
            title={bn ? 'ফন্ট বড় করুন' : 'Increase font'}
          >
            A+
          </button>
          <button
            type="button"
            onClick={() => setOfflineBarOpen((v) => !v)}
            title={bn ? '৬০৪ পৃষ্ঠা অফলাইন ডাউনলোড' : '604-Page Offline Download'}
            className={`h-9 px-2.5 rounded-xl text-xs font-bold font-bengali inline-flex items-center gap-1.5 cursor-pointer border transition-colors ${
              mushafOffline.cachedPages >= MUSHAF_TOTAL_PAGES
                ? 'bg-emerald-700/15 border-emerald-600/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] border-transparent text-[var(--nq-brand)]'
            }`}
          >
            {mushafOffline.status === 'downloading' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : mushafOffline.cachedPages >= MUSHAF_TOTAL_PAGES ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="tabular-nums">
              {bn
                ? `${toBnDigits(mushafOffline.cachedPages)}/৬০৪`
                : `${mushafOffline.cachedPages}/604`}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible 604-Page Batch Offline Control Panel */}
      {(offlineBarOpen || mushafOffline.status === 'downloading' || mushafOffline.status === 'paused') && (
        <div className="p-3.5 rounded-2xl bg-[var(--nq-surface)] border border-[var(--nq-border)] space-y-2.5 font-bengali">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--nq-text)]">
              <HardDrive className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
              <span>
                {mushafOffline.cachedPages >= MUSHAF_TOTAL_PAGES
                  ? bn
                    ? 'সম্পূর্ণ ৬০৪ পৃষ্ঠা অফলাইনে সংরক্ষিত'
                    : 'All 604 Pages Ready Offline'
                  : bn
                  ? `মুসহাফ অফলাইন: ${toBnDigits(mushafOffline.cachedPages)} / ৬০৪ পৃষ্ঠা`
                  : `Mushaf Offline: ${mushafOffline.cachedPages} / 604 pages`}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {mushafOffline.status === 'downloading' ? (
                <button
                  type="button"
                  onClick={pauseMushafDownload}
                  className="h-8 px-3 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold text-[var(--nq-brand)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>{bn ? 'বিরতি' : 'Pause'}</span>
                </button>
              ) : mushafOffline.cachedPages < MUSHAF_TOTAL_PAGES ? (
                <button
                  type="button"
                  onClick={() => void startOrResumeMushafDownload()}
                  className="h-8 px-3 rounded-xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  {mushafOffline.cachedPages > 0 ? (
                    <Play className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {mushafOffline.cachedPages > 0
                      ? bn
                        ? 'চালিয়ে যান'
                        : 'Resume'
                      : bn
                      ? '৬০৪ পৃষ্ঠা সেভ'
                      : 'Save All 604'}
                  </span>
                </button>
              ) : null}

              {mushafOffline.cachedPages > 0 && mushafOffline.status !== 'downloading' && (
                <button
                  type="button"
                  onClick={() => void clearMushafOfflineCache()}
                  aria-label={bn ? 'অফলাইন ক্যাশ মুছুন' : 'Clear offline cache'}
                  className="w-8 h-8 rounded-xl bg-[var(--nq-sand)] text-[var(--nq-muted)] hover:text-red-600 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-[var(--nq-sand)] overflow-hidden">
            <div
              className="h-full bg-[var(--nq-brand)] transition-all duration-300"
              style={{ width: `${Math.round((mushafOffline.cachedPages / MUSHAF_TOTAL_PAGES) * 100)}%` }}
            />
          </div>

          {mushafOffline.storageWarning && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300">
              {bn
                ? 'সতর্কতা: ডিভাইসে ফাঁকা স্টোরেজ কম হতে পারে।'
                : 'Low available browser storage detected.'}
            </p>
          )}
          {mushafOffline.errorMessage === 'offline' && (
            <p className="text-[11px] text-red-600 dark:text-red-400">
              {bn
                ? 'অফলাইন সংরক্ষণের জন্য অনুগ্রহ করে ইন্টারনেট সংযোগ চালু করুন।'
                : 'Internet connection required to download remaining pages.'}
            </p>
          )}
          {mushafOffline.errorMessage === 'partial' && mushafOffline.failedPages.length > 0 && (
            <p className="text-[11px] text-[var(--nq-muted)]">
              {bn
                ? `${toBnDigits(mushafOffline.failedPages.length)}টি পৃষ্ঠা ডাউনলোড বাকি আছে — "চালিয়ে যান" চাপুন।`
                : `${mushafOffline.failedPages.length} pages failed — tap Resume to retry remaining pages.`}
            </p>
          )}
        </div>
      )}

      {/* Mode Switcher */}
      <div className="p-1 rounded-2xl bg-[var(--nq-sand)] grid grid-cols-4 gap-1">
        {(
          [
            { id: 'noorani', bn: 'নূরানী', en: 'Noorani' },
            { id: 'hafezi', bn: 'হাফেজী', en: 'Hafezi' },
            { id: 'madani', bn: 'মাদানী', en: 'Madani' },
            { id: 'uthmani', bn: 'উসমানী', en: 'Uthmani' },
          ] as Array<{ id: MushafScriptMode; bn: string; en: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`min-h-[38px] rounded-xl text-xs sm:text-sm font-bengali transition-all cursor-pointer ${
              mode === tab.id
                ? 'bg-[var(--nq-surface)] text-[var(--nq-text)] font-bold shadow-xs'
                : 'text-[var(--nq-text-secondary)] font-medium'
            }`}
          >
            {bn ? tab.bn : tab.en}
          </button>
        ))}
      </div>

      {/* Quick Surah & Juz Jump Selectors */}
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label={bn ? 'সূরা অনুযায়ী পৃষ্ঠায় যান' : 'Jump to Surah page'}
          value={pageMeta.surahNum}
          onChange={(e) => {
            const sNum = Number(e.target.value);
            const targetPage = SURAH_MUSHAF_START_PAGES[sNum] ?? 1;
            setPage(targetPage);
          }}
          className="h-10 px-3 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-xs font-semibold font-bengali text-[var(--nq-text)] outline-none cursor-pointer"
        >
          {Array.from({ length: 114 }, (_, i) => i + 1).map((sNum) => {
            const matched = surahs.find((x) => x.number === sNum);
            const label = bn
              ? `${toBnDigits(sNum)}. ${getSurahBnName(sNum, matched?.englishName)}`
              : `${sNum}. ${matched?.englishName ?? `Surah ${sNum}`}`;
            return (
              <option key={sNum} value={sNum}>
                {label} ({bn ? `পৃ. ${toBnDigits(SURAH_MUSHAF_START_PAGES[sNum] ?? 1)}` : `p.${SURAH_MUSHAF_START_PAGES[sNum] ?? 1}`})
              </option>
            );
          })}
        </select>

        <select
          aria-label={bn ? 'পারা অনুযায়ী পৃষ্ঠায় যান' : 'Jump to Juz page'}
          value={pageMeta.juz}
          onChange={(e) => {
            const juzNum = Number(e.target.value);
            const j = JUZ_LIST.find((x) => x.number === juzNum);
            if (j) setPage(j.page);
          }}
          className="h-10 px-3 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] focus:border-[var(--nq-brand)] text-xs font-semibold font-bengali text-[var(--nq-text)] outline-none cursor-pointer"
        >
          {JUZ_LIST.map((j) => (
            <option key={j.number} value={j.number}>
              {bn
                ? `পারা ${toBnDigits(j.number)} · ${j.nameBn} (পৃ. ${toBnDigits(j.page)})`
                : `Juz ${j.number} · ${j.nameAr} (p.${j.page})`}
            </option>
          ))}
        </select>
      </div>

      {/* Page Navigation Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={page >= 604}
          onClick={() => setPage((p) => Math.min(604, p + 1))}
          className="min-h-[42px] px-3.5 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold font-bengali inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{bn ? 'পরবর্তী পৃষ্ঠা' : 'Next Page'}</span>
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(normalizeDigits(jumpInput.trim()));
            if (Number.isFinite(n) && n >= 1 && n <= 604) {
              setPage(Math.round(n));
              setJumpInput('');
            }
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            inputMode="numeric"
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            placeholder={bn ? `পৃষ্ঠা (${toBnDigits(page)})` : `Pg ${page}`}
            aria-label={bn ? 'পৃষ্ঠা নম্বর' : 'Page number'}
            className="w-24 h-10 px-2.5 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs text-center font-bengali outline-none focus:border-[var(--nq-brand)]"
          />
          <button
            type="submit"
            className="h-10 px-3 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold font-bengali cursor-pointer"
          >
            {bn ? 'যান' : 'Go'}
          </button>
        </form>

        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="min-h-[42px] px-3.5 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] text-xs font-bold font-bengali inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
        >
          <span>{bn ? 'পূর্ববর্তী পৃষ্ঠা' : 'Prev Page'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Ornamental Traditional Mushaf Page Frame */}
      <div
        className={`rounded-3xl border-2 p-2 sm:p-3 shadow-sm ${
          mode === 'hafezi'
            ? 'border-[var(--nq-brand)]/45 bg-[#fcf7ea] dark:bg-[#1a1510]'
            : mode === 'noorani'
            ? 'border-[var(--nq-brand)]/40 bg-[#fdfbf6] dark:bg-[#171310]'
            : 'border-[var(--nq-border)] bg-[var(--nq-surface)]'
        }`}
      >
        <div className="rounded-2xl border border-[var(--nq-brand)]/25 p-4 sm:p-6 min-h-[58vh] flex flex-col justify-between space-y-5">
          {/* Top Page Frame Header */}
          <div className="flex items-center justify-between text-xs font-bengali text-[var(--nq-brand)] border-b border-[var(--nq-brand)]/20 pb-2">
            <span>{pageMeta.surahName}</span>
            <span className="font-bold tabular-nums">
              {bn ? `পৃষ্ঠা ${toBnDigits(page)}` : `Page ${page}`}
            </span>
            <span>{bn ? `পারা ${toBnDigits(pageMeta.juz)}` : `Juz ${pageMeta.juz}`}</span>
          </div>

          {loading ? (
            <div className="py-24 flex flex-col items-center gap-3 text-[var(--nq-muted)]">
              <Loader2 className="w-7 h-7 animate-spin text-[var(--nq-brand)]" />
              <p className="text-sm font-bengali">
                {bn ? 'মুসহাফ পৃষ্ঠা লোড হচ্ছে...' : 'Loading Mushaf page...'}
              </p>
            </div>
          ) : error ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm font-bengali text-[var(--nq-text-secondary)]">{error}</p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="px-4 py-2 rounded-xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-xs font-bold font-bengali cursor-pointer"
              >
                {bn ? 'আবার চেষ্টা করুন' : 'Retry'}
              </button>
            </div>
          ) : (
            <div className="space-y-5 flex-1">
              {groupedSections.map((sec) => {
                const startsAtOne = sec.verses[0]?.numberInSurah === 1;
                const cleanBismillah =
                  startsAtOne && sec.surah.number !== 1 && sec.surah.number !== 9;
                return (
                  <div key={sec.surah.number} className="space-y-3">
                    {startsAtOne && (
                      <div className="space-y-2.5">
                        <div className="py-2 px-4 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-brand)]/35 flex items-center justify-between gap-3">
                          <span className="text-xs font-bold font-bengali text-[var(--nq-brand)]">
                            {bn
                              ? `${toBnDigits(sec.surah.number)}. ${getSurahBnName(sec.surah.number, sec.surah.englishName)}`
                              : `${sec.surah.number}. ${sec.surah.englishName}`}
                          </span>
                          <span dir="rtl" lang="ar" className="font-arabic text-xl text-[var(--nq-text)]">
                            {sec.surah.name}
                          </span>
                        </div>
                        {cleanBismillah && (
                          <p
                            dir="rtl"
                            lang="ar"
                            style={{ fontFamily: arabicFontFamily }}
                            className="text-center text-2xl text-[var(--nq-brand)] py-1"
                          >
                            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                          </p>
                        )}
                      </div>
                    )}

                    {/* Flowing Mushaf Paragraph — tap any verse to open translation/tafsir sheet */}
                    <div
                      dir="rtl"
                      lang="ar"
                      style={{
                        fontFamily: arabicFontFamily,
                        fontSize: `${fontScale}px`,
                        lineHeight: mode === 'hafezi' ? 2.35 : 2.15,
                      }}
                      className="text-justify text-[var(--nq-text)] select-text"
                    >
                      {sec.verses.map((v) => {
                        const cleanText =
                          cleanBismillah && v.numberInSurah === 1
                            ? v.text.replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '')
                            : v.text;
                        return (
                          <button
                            key={v.number}
                            type="button"
                            onClick={() => setSelectedAyah(v)}
                            className="inline text-right hover:bg-[var(--nq-brand)]/12 rounded px-0.5 transition-colors cursor-pointer"
                          >
                            <span>{cleanText}</span>
                            <span className="inline-block mx-1.5 text-[0.72em] text-[var(--nq-brand)] font-normal">
                              ﴿{toArDigits(v.numberInSurah)}﴾
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Page Indicator */}
          <div className="pt-2 border-t border-[var(--nq-brand)]/20 flex items-center justify-between text-[11px] font-bengali text-[var(--nq-muted)]">
            <span>{bn ? 'যেকোনো আয়াতে ট্যাপ করে অনুবাদ ও তাফসীর দেখুন' : 'Tap any ayah for translation & tafsir'}</span>
            <span className="font-bold text-[var(--nq-brand)] tabular-nums">
              {bn ? toBnDigits(page) : page} / {bn ? '৬০৪' : '604'}
            </span>
          </div>
        </div>
      </div>

      {/* Tap-to-Open Ayah Quick Sheet */}
      {selectedAyah && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            bn
              ? `${getSurahBnName(selectedAyah.surah.number)} · ${toBnDigits(selectedAyah.surah.number)}:${toBnDigits(selectedAyah.numberInSurah)}`
              : `${selectedAyah.surah.englishName} · ${selectedAyah.surah.number}:${selectedAyah.numberInSurah}`
          }
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setSelectedAyah(null)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={ayahSheetRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl p-5 space-y-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {bn
                  ? `${getSurahBnName(selectedAyah.surah.number)} · ${toBnDigits(selectedAyah.surah.number)}:${toBnDigits(selectedAyah.numberInSurah)}`
                  : `${selectedAyah.surah.englishName} · ${selectedAyah.surah.number}:${selectedAyah.numberInSurah}`}
              </h3>
              <button
                type="button"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setSelectedAyah(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p dir="rtl" lang="ar" className="font-arabic text-2xl leading-[2.1] text-right">
              {selectedAyah.text}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(selectedAyah.text);
                    setCopiedKey(`${selectedAyah.number}`);
                    window.setTimeout(() => setCopiedKey(null), 1500);
                  } catch {
                    // ignore
                  }
                }}
                className="min-h-[44px] rounded-2xl bg-[var(--nq-sand)] text-sm font-bold font-bengali flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedKey === `${selectedAyah.number}` ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4 text-[var(--nq-brand)]" />
                )}
                <span>{bn ? 'কপি করুন' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = surahs.find((s) => s.number === selectedAyah.surah.number);
                  setSelectedAyah(null);
                  if (target) onOpenSurahAyah(target, selectedAyah.numberInSurah);
                }}
                className="min-h-[44px] rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{bn ? 'তাফসীর ও অনুবাদ' : 'Open Tafsir'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
