import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  HardDrive,
  Headphones,
  Layers,
  Loader2,
  Pause,
  Play,
  ScrollText,
  Sparkles,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  clearMushafOfflineCache,
  MUSHAF_TOTAL_PAGES,
  pauseMushafDownload,
  startOrResumeMushafDownload,
  useMushafDownloadState,
} from '../lib/mushafOffline';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  clearHadithOfflineCache,
  downloadAllHadithBooksOffline,
  downloadSingleHadithBookOffline,
  fetchClientHadithMeta,
  getHadithOfflineStats,
  type ClientBookMeta,
  type HadithOfflineStats,
} from '../lib/clientHadithStore';
import { formatAudioSize, type OfflineSurahMeta } from '../lib/offlineAudio';
import { getDeviceStorageEstimate } from '../lib/offlineStore';
import {
  clearQuranOfflineCache,
  downloadAllQuranSurahs,
  getQuranOfflineStats,
  type QuranOfflineStats,
} from '../lib/quranApi';
import {
  ALL_TAFSIR_LANGS,
  deleteTafsirOfflineData,
  downloadFullTafsirOffline,
  getAllTafsirOfflineStats,
  TAFSIR_LANG_META,
  VERIFIED_TAFSIR_SOURCES,
  type TafsirLang,
  type TafsirOfflineStats,
} from '../lib/tafsirApi';
import {
  clearWbwOffline,
  downloadAllWbwOffline,
  getWbwOfflineStats,
} from '../lib/wordByWordApi';
import { toBnDigits } from '../lib/tafhimData';
import { useDialogA11y } from '../lib/useDialogA11y';
import type { UiLang } from '../types';

export type OfflineCenterTab = 'overview' | 'tafsir' | 'hadith' | 'audio';

interface OfflineCenterModalProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  dark: boolean;
  initialTab?: OfflineCenterTab;
  offlineAudioItems: OfflineSurahMeta[];
  onPlayOfflineAudio: (item: OfflineSurahMeta) => void;
  onDeleteOfflineAudio: (item: OfflineSurahMeta) => void;
}

function fmtSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function OfflineCenterModal({
  open,
  onClose,
  uiLang,
  dark,
  initialTab = 'overview',
  offlineAudioItems,
  onPlayOfflineAudio,
  onDeleteOfflineAudio,
}: OfflineCenterModalProps) {
  const bn = uiLang === 'bn';
  const isOnline = useOnlineStatus();
  const [tab, setTab] = useState<OfflineCenterTab>(initialTab);
  const [tafsirLangFilter, setTafsirLangFilter] = useState<'all' | TafsirLang>('all');

  const [storageEst, setStorageEst] = useState({ usageBytes: 0, quotaBytes: 0 });
  const [quranStats, setQuranStats] = useState<QuranOfflineStats>({
    downloadedSurahs: 0,
    totalSurahs: 114,
    hasSurahList: false,
    isComplete: false,
  });
  const [hadithStats, setHadithStats] = useState<HadithOfflineStats>({
    cachedSlugs: [],
    cachedBooks: 0,
    totalBooks: 25,
    hasMeta: false,
    hasSubjects: false,
    isComplete: false,
  });
  const [hadithBooks, setHadithBooks] = useState<ClientBookMeta[]>([]);
  const [tafsirStats, setTafsirStats] = useState<Record<string, TafsirOfflineStats>>({});
  const [wbwStats, setWbwStats] = useState({ downloadedSurahs: 0, totalSurahs: 114, isComplete: false });

  // Active download controllers
  const [quranProg, setQuranProg] = useState<{ done: number; total: number } | null>(null);
  const [wbwProg, setWbwProg] = useState<{ done: number; total: number } | null>(null);
  const [hadithProg, setHadithProg] = useState<{ done: number; total: number; label: string } | null>(null);
  const [downloadingBookSlug, setDownloadingBookSlug] = useState<string | null>(null);
  const [tafsirProg, setTafsirProg] = useState<{
    sourceId: string;
    done: number;
    total: number;
    bytes: number;
    failed: number;
  } | null>(null);

  const quranAbortRef = useRef<AbortController | null>(null);
  const wbwAbortRef = useRef<AbortController | null>(null);
  const hadithAbortRef = useRef<AbortController | null>(null);
  const tafsirAbortRef = useRef<AbortController | null>(null);
  const mushafOffline = useMushafDownloadState();
  const dialogPanelRef = useRef<HTMLDivElement | null>(null);

  useDialogA11y(open, dialogPanelRef, onClose);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const refreshAllStats = useCallback(async () => {
    const [est, qSt, hSt, tSt, wSt] = await Promise.all([
      getDeviceStorageEstimate(),
      getQuranOfflineStats(),
      getHadithOfflineStats(),
      getAllTafsirOfflineStats(),
      getWbwOfflineStats(),
    ]);
    setStorageEst(est);
    setQuranStats(qSt);
    setHadithStats(hSt);
    setTafsirStats(tSt);
    setWbwStats(wSt);
    fetchClientHadithMeta()
      .then((m) => setHadithBooks(m.books || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    void refreshAllStats();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, refreshAllStats]);

  if (!open) return null;

  const num = (n: number | string) => (bn ? toBnDigits(String(n)) : String(n));
  const audioTotalBytes = offlineAudioItems.reduce((s, x) => s + x.totalSizeBytes, 0);
  const completedTafsirsCount = Object.values(tafsirStats).filter((s) => s.isComplete).length;

  const handleDownloadQuran = async () => {
    if (quranProg) {
      quranAbortRef.current?.abort();
      setQuranProg(null);
      return;
    }
    const ctrl = new AbortController();
    quranAbortRef.current = ctrl;
    setQuranProg({ done: quranStats.downloadedSurahs, total: 114 });
    try {
      await downloadAllQuranSurahs(
        (p) => setQuranProg({ done: p.done, total: p.total }),
        ctrl.signal
      );
    } finally {
      quranAbortRef.current = null;
      setQuranProg(null);
      void refreshAllStats();
    }
  };

  const handleDownloadWbw = async () => {
    if (wbwProg) {
      wbwAbortRef.current?.abort();
      setWbwProg(null);
      return;
    }
    const ctrl = new AbortController();
    wbwAbortRef.current = ctrl;
    setWbwProg({ done: wbwStats.downloadedSurahs, total: 114 });
    try {
      await downloadAllWbwOffline(
        (p) => setWbwProg({ done: p.done, total: p.total }),
        ctrl.signal,
        uiLang
      );
    } finally {
      wbwAbortRef.current = null;
      setWbwProg(null);
      void refreshAllStats();
    }
  };

  const handleDownloadAllHadith = async () => {
    if (hadithProg) {
      hadithAbortRef.current?.abort();
      setHadithProg(null);
      return;
    }
    const ctrl = new AbortController();
    hadithAbortRef.current = ctrl;
    setHadithProg({ done: hadithStats.cachedBooks, total: hadithStats.totalBooks, label: '' });
    try {
      await downloadAllHadithBooksOffline(
        (p) => setHadithProg({ done: p.done, total: p.total, label: p.currentBook }),
        ctrl.signal
      );
    } finally {
      hadithAbortRef.current = null;
      setHadithProg(null);
      void refreshAllStats();
    }
  };

  const handleDownloadSingleBook = async (slug: string) => {
    setDownloadingBookSlug(slug);
    try {
      await downloadSingleHadithBookOffline(slug);
    } finally {
      setDownloadingBookSlug(null);
      void refreshAllStats();
    }
  };

  const handleDownloadTafsir = async (sourceId: string) => {
    if (tafsirProg?.sourceId === sourceId) {
      tafsirAbortRef.current?.abort();
      setTafsirProg(null);
      return;
    }
    if (tafsirAbortRef.current) {
      tafsirAbortRef.current.abort();
    }
    const ctrl = new AbortController();
    tafsirAbortRef.current = ctrl;
    const cur = tafsirStats[sourceId];
    setTafsirProg({
      sourceId,
      done: cur?.downloadedSurahs || 0,
      total: 114,
      bytes: cur?.bytes || 0,
      failed: 0,
    });
    try {
      await downloadFullTafsirOffline(
        sourceId,
        (p) =>
          setTafsirProg({
            sourceId: p.sourceId,
            done: p.done,
            total: p.total,
            bytes: p.bytes,
            failed: p.failed,
          }),
        ctrl.signal
      );
    } finally {
      tafsirAbortRef.current = null;
      setTafsirProg(null);
      void refreshAllStats();
    }
  };

  const handleDeleteTafsir = async (sourceId: string) => {
    await deleteTafsirOfflineData(sourceId);
    void refreshAllStats();
  };

  const visibleTafsirs = VERIFIED_TAFSIR_SOURCES.filter(
    (s) => tafsirLangFilter === 'all' || s.lang === tafsirLangFilter
  );

  const cardSurface = dark
    ? 'bg-[#101b17] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#f8f6f0] border-[#052e24]/12 text-[#052e24]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bn ? 'অফলাইন সেন্টার' : 'Offline Center'}
      className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <button
        type="button"
        aria-label={bn ? 'বন্ধ করুন' : 'Close Offline Center'}
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px] cursor-pointer"
      />

      <div
        ref={dialogPanelRef}
        className={`relative z-10 w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden font-bengali ${
          dark
            ? 'bg-[#080f0d] border-[#d6b36a]/30 text-[#f5f2ea]'
            : 'bg-white border-[#052e24]/15 text-[#052e24]'
        }`}
      >
        {/* Header */}
        <div className="bg-[#052e24] text-[#f0d99a] px-5 py-4 flex items-center justify-between gap-3 border-b border-[#d6b36a]/30 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#d6b36a]/15 border border-[#d6b36a]/40 flex items-center justify-center shrink-0">
              <HardDrive className="w-4 h-4 text-[#f0d99a]" />
            </span>
            <div className="min-w-0">
              <h3 className="font-bold text-base leading-tight truncate">
                {bn ? 'অফলাইন সেন্টার (ইন্টারনেট ছাড়াই)' : 'Offline Center (No Internet)'}
              </h3>
              <p className="text-[11px] text-[#f5f2ea]/75 flex items-center gap-1.5 mt-0.5">
                {isOnline ? (
                  <>
                    <Wifi className="w-3 h-3 text-emerald-400" />
                    <span>{bn ? 'অনলাইন — ডাউনলোড করা যাবে' : 'Online — ready to download'}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-amber-300" />
                    <span>{bn ? 'অফলাইন মোড চালু' : 'Offline mode active'}</span>
                  </>
                )}
                {storageEst.usageBytes > 0 && (
                  <>
                    <span className="opacity-40">·</span>
                    <span className="tabular-nums">
                      {fmtSize(storageEst.usageBytes)}
                      {storageEst.quotaBytes > 0 ? ` / ${fmtSize(storageEst.quotaBytes)}` : ''}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          className={`px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto shrink-0 ${
            dark ? 'bg-[#0b1612] border-white/10' : 'bg-[#f8f6f0] border-[#052e24]/10'
          }`}
        >
          {(
            [
              { id: 'overview', bn: 'একনজরে', en: 'Overview', icon: <Sparkles className="w-3.5 h-3.5" /> },
              {
                id: 'tafsir',
                bn: `তাফসীর (${num(completedTafsirsCount)}/${num(VERIFIED_TAFSIR_SOURCES.length)})`,
                en: `Tafsir (${completedTafsirsCount}/${VERIFIED_TAFSIR_SOURCES.length})`,
                icon: <BookOpen className="w-3.5 h-3.5" />,
              },
              {
                id: 'hadith',
                bn: `হাদীস (${num(hadithStats.cachedBooks)}/${num(hadithStats.totalBooks)})`,
                en: `Hadith (${hadithStats.cachedBooks}/${hadithStats.totalBooks})`,
                icon: <ScrollText className="w-3.5 h-3.5" />,
              },
              {
                id: 'audio',
                bn: `অডিও (${num(offlineAudioItems.length)})`,
                en: `Audio (${offlineAudioItems.length})`,
                icon: <Headphones className="w-3.5 h-3.5" />,
              },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/50'
                    : 'opacity-75 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {t.icon}
                <span>{bn ? t.bn : t.en}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'overview' && (
            <>
              <p className="text-xs opacity-75 leading-relaxed">
                {bn
                  ? `নিচের প্যাকগুলো একবার ডাউনলোড করে রাখলে মোবাইল, ট্যাবলেট ও ডেস্কটপে ইন্টারনেট ছাড়াই পূর্ণ কুরআন, ${num(VERIFIED_TAFSIR_SOURCES.length)}টি তাফসীর (৬ ভাষা), সব ২৫টি হাদীস গ্রন্থ, দোয়া ও ইসলামিক লাইফস্টাইল টুল ব্যবহার করতে পারবেন।`
                  : `Download once to use the full Quran, ${VERIFIED_TAFSIR_SOURCES.length} Tafsirs (6 languages), all 25 Hadith books, Duas, and Islamic Lifestyle tools completely offline across mobile, tablet, and desktop.`}
              </p>

              {/* Quran Card */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#d6b36a]" />
                      {bn ? 'পূর্ণ কুরআন (১১৪ সূরা)' : 'Complete Quran (114 Surahs)'}
                    </h4>
                    <p className="text-[11px] opacity-70 mt-0.5">
                      {bn
                        ? 'আরবি + বাংলা অনুবাদ + ইংরেজি অনুবাদ + উচ্চারণ'
                        : 'Arabic + Bangla + English + Transliteration'}
                    </p>
                  </div>
                  {quranStats.isComplete ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      {bn ? 'প্রস্তুত' : 'Ready'}
                    </span>
                  ) : (
                    <span className="text-xs font-bold tabular-nums text-[#d6b36a] shrink-0">
                      {num(quranStats.downloadedSurahs)} / {num(114)}
                    </span>
                  )}
                </div>

                {(quranProg || quranStats.downloadedSurahs > 0) && (
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0b4635] to-[#d6b36a] transition-all"
                      style={{
                        width: `${Math.round(
                          ((quranProg ? quranProg.done : quranStats.downloadedSurahs) / 114) * 100
                        )}%`,
                      }}
                    />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!isOnline && !quranProg}
                    onClick={() => void handleDownloadQuran()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold hover:bg-[#0b4635] disabled:opacity-45 cursor-pointer"
                  >
                    {quranProg ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>
                          {bn
                            ? `ডাউনলোড হচ্ছে (${num(quranProg.done)}/${num(114)}) · বাতিল`
                            : `Downloading (${quranProg.done}/114) · Cancel`}
                        </span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {quranStats.isComplete
                            ? bn
                              ? 'পুনরায় যাচাই করুন'
                              : 'Verify All'
                            : bn
                            ? 'সব ১১৪ সূরা ডাউনলোড করুন'
                            : 'Download All 114 Surahs'}
                        </span>
                      </>
                    )}
                  </button>
                  {quranStats.downloadedSurahs > 0 && !quranProg && (
                    <button
                      type="button"
                      onClick={() => void clearQuranOfflineCache().then(refreshAllStats)}
                      className="p-2 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 cursor-pointer"
                      title={bn ? 'ক্যাশ মুছুন' : 'Clear cache'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Word-by-Word 114-Surah Offline Pack Card */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#d6b36a]" />
                      {bn ? 'শব্দে শব্দে অর্থ (১১৪ সূরা)' : 'Word-by-Word Meanings (114 Surahs)'}
                    </h4>
                    <p className="text-[11px] opacity-70 mt-0.5">
                      {bn
                        ? 'প্রতিটি আরবি শব্দের অনুবাদ, রুট ও ব্যাকরণ অফলাইনে সেভ করুন'
                        : 'Save word-by-word translations, Arabic roots & morphology offline'}
                    </p>
                  </div>
                  {wbwStats.isComplete ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      {bn ? 'প্রস্তুত' : 'Ready'}
                    </span>
                  ) : (
                    <span className="text-xs font-bold tabular-nums text-[#d6b36a] shrink-0">
                      {num(wbwStats.downloadedSurahs)} / {num(114)}
                    </span>
                  )}
                </div>

                {(wbwProg || wbwStats.downloadedSurahs > 0) && (
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0b4635] to-[#d6b36a] transition-all"
                      style={{
                        width: `${Math.round(
                          ((wbwProg ? wbwProg.done : wbwStats.downloadedSurahs) / 114) * 100
                        )}%`,
                      }}
                    />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!isOnline && !wbwProg}
                    onClick={() => void handleDownloadWbw()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold hover:bg-[#0b4635] disabled:opacity-45 cursor-pointer"
                  >
                    {wbwProg ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>
                          {bn
                            ? `ডাউনলোড হচ্ছে (${num(wbwProg.done)}/${num(114)}) · বাতিল`
                            : `Downloading (${wbwProg.done}/114) · Cancel`}
                        </span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {wbwStats.isComplete
                            ? bn
                              ? 'পুনরায় যাচাই করুন'
                              : 'Verify All'
                            : bn
                            ? 'সব ১১৪ সূরা শব্দার্থ সেভ'
                            : 'Save All 114 Surahs'}
                        </span>
                      </>
                    )}
                  </button>
                  {wbwStats.downloadedSurahs > 0 && !wbwProg && (
                    <button
                      type="button"
                      onClick={() => void clearWbwOffline().then(refreshAllStats)}
                      className="p-2 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 cursor-pointer"
                      title={bn ? 'শব্দার্থ ক্যাশ মুছুন' : 'Clear WBW cache'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Hadith Card */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm flex items-center gap-2">
                      <ScrollText className="w-4 h-4 text-[#d6b36a]" />
                      {bn ? 'সব ২৫টি হাদীস গ্রন্থ (অফলাইন)' : 'All 25 Hadith Books (Offline)'}
                    </h4>
                    <p className="text-[11px] opacity-70 mt-0.5">
                      {bn
                        ? 'সহীহ বুখারী, মুসলিম, আবু দাউদ, তিরমিযী, নাসায়ী, ইবনে মাজাহ ও অন্যান্য ১৯টি গ্রন্থ'
                        : 'Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasai, Ibn Majah & 19 more'}
                    </p>
                  </div>
                  {hadithStats.isComplete ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      {bn ? 'প্রস্তুত' : 'Ready'}
                    </span>
                  ) : (
                    <span className="text-xs font-bold tabular-nums text-[#d6b36a] shrink-0">
                      {num(hadithStats.cachedBooks)} / {num(hadithStats.totalBooks)}
                    </span>
                  )}
                </div>

                {(hadithProg || hadithStats.cachedBooks > 0) && (
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0b4635] to-[#d6b36a] transition-all"
                      style={{
                        width: `${Math.round(
                          ((hadithProg ? hadithProg.done : hadithStats.cachedBooks) /
                            Math.max(1, hadithStats.totalBooks)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadAllHadith()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold hover:bg-[#0b4635] cursor-pointer"
                  >
                    {hadithProg ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>
                          {bn
                            ? `${hadithProg.label ? hadithProg.label + ' ' : ''}(${num(hadithProg.done)}/${num(hadithProg.total)}) · বাতিল`
                            : `Saving (${hadithProg.done}/${hadithProg.total}) · Cancel`}
                        </span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {hadithStats.isComplete
                            ? bn
                              ? 'সব হাদীস সংরক্ষিত ✓'
                              : 'All Hadith Saved ✓'
                            : bn
                            ? 'সব হাদীস অফলাইনে সেভ করুন'
                            : 'Save All Hadith Offline'}
                        </span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('hadith')}
                    className="px-3 py-2 rounded-xl border border-current/15 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    {bn ? 'গ্রন্থ তালিকা' : 'View Books'}
                  </button>
                </div>
              </div>

              {/* 604-Page Mushaf Card */}
              <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#d6b36a]" />
                      {bn ? '৬০৪ পৃষ্ঠা মুসহাফ (অফলাইন)' : '604-Page Mushaf (Offline)'}
                    </h4>
                    <p className="text-[11px] opacity-70 mt-0.5">
                      {bn
                        ? 'নূরানী, হাফেজী, মাদানী ও উসমানী মুসহাফ পৃষ্ঠা'
                        : 'Noorani, Hafezi, Madani & Uthmani Mushaf pages'}
                    </p>
                  </div>
                  {mushafOffline.cachedPages >= MUSHAF_TOTAL_PAGES ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      {bn ? 'প্রস্তুত' : 'Ready'}
                    </span>
                  ) : (
                    <span className="text-xs font-bold tabular-nums text-[#d6b36a] shrink-0">
                      {num(mushafOffline.cachedPages)} / {num(MUSHAF_TOTAL_PAGES)}
                    </span>
                  )}
                </div>

                {(mushafOffline.status === 'downloading' || mushafOffline.cachedPages > 0) && (
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0b4635] to-[#d6b36a] transition-all"
                      style={{
                        width: `${Math.round((mushafOffline.cachedPages / MUSHAF_TOTAL_PAGES) * 100)}%`,
                      }}
                    />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {mushafOffline.status === 'downloading' ? (
                    <button
                      type="button"
                      onClick={pauseMushafDownload}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold hover:bg-[#0b4635] cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>
                        {bn
                          ? `বিরতি (${num(mushafOffline.cachedPages)}/${num(MUSHAF_TOTAL_PAGES)})`
                          : `Pause (${mushafOffline.cachedPages}/604)`}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={(!isOnline && mushafOffline.cachedPages < MUSHAF_TOTAL_PAGES) || mushafOffline.cachedPages >= MUSHAF_TOTAL_PAGES}
                      onClick={() => void startOrResumeMushafDownload()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold hover:bg-[#0b4635] disabled:opacity-45 cursor-pointer"
                    >
                      {mushafOffline.cachedPages > 0 && mushafOffline.cachedPages < MUSHAF_TOTAL_PAGES ? (
                        <Play className="w-3.5 h-3.5" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {mushafOffline.cachedPages >= MUSHAF_TOTAL_PAGES
                          ? bn
                            ? 'সব ৬০৪ পৃষ্ঠা সংরক্ষিত ✓'
                            : 'All 604 Pages Saved ✓'
                          : mushafOffline.cachedPages > 0
                          ? bn
                            ? 'বাকিগুলো রিজিউম করুন'
                            : 'Resume Remaining'
                          : bn
                          ? 'সব ৬০৪ পৃষ্ঠা ডাউনলোড করুন'
                          : 'Download All 604 Pages'}
                      </span>
                    </button>
                  )}

                  {mushafOffline.cachedPages > 0 && mushafOffline.status !== 'downloading' && (
                    <button
                      type="button"
                      onClick={() => void clearMushafOfflineCache()}
                      className="p-2 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 cursor-pointer"
                      title={bn ? 'মুসহাফ ক্যাশ মুছুন' : 'Clear Mushaf cache'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Tafsir & Lifestyle Summary Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTab('tafsir')}
                  className={`rounded-2xl border p-4 text-left space-y-1 hover:border-[#d6b36a]/60 transition cursor-pointer ${cardSurface}`}
                >
                  <p className="font-bold text-sm flex items-center justify-between">
                    <span>
                      {bn
                        ? `${num(VERIFIED_TAFSIR_SOURCES.length)}টি তাফসীর গ্রন্থ (৬ ভাষা)`
                        : `${VERIFIED_TAFSIR_SOURCES.length} Tafsir Books (6 Languages)`}
                    </span>
                    <span className="text-xs text-[#d6b36a] tabular-nums">
                      {num(completedTafsirsCount)}/{num(VERIFIED_TAFSIR_SOURCES.length)}
                    </span>
                  </p>
                  <p className="text-[11px] opacity-70">
                    {bn
                      ? 'বাংলা · العربية · English · Indonesia · Русский · اردو — সব অফলাইনে সেভ করুন'
                      : 'Bangla · Arabic · English · Indonesian · Russian · Urdu — save offline'}
                  </p>
                </button>

                <div className={`rounded-2xl border p-4 space-y-1 ${cardSurface}`}>
                  <p className="font-bold text-sm flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{bn ? 'দোয়া ও লাইফস্টাইল' : 'Duas & Lifestyle'}</span>
                  </p>
                  <p className="text-[11px] opacity-70">
                    {bn
                      ? '৪২২টি দোয়া, তাসবীহ, যাকাত, কিবলা ও নামাজের সময়সূচি অফলাইনে কাজ করে।'
                      : '422 Duas, Tasbih, Zakat, Qibla & Prayer calculator work offline.'}
                  </p>
                </div>
              </div>
            </>
          )}

          {tab === 'tafsir' && (
            <>
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                <button
                  type="button"
                  onClick={() => setTafsirLangFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                    tafsirLangFilter === 'all'
                      ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/50'
                      : dark
                      ? 'border-white/10 hover:bg-white/5'
                      : 'border-[#052e24]/15 hover:bg-[#f8f6f0]'
                  }`}
                >
                  {bn
                    ? `সব (${num(VERIFIED_TAFSIR_SOURCES.length)})`
                    : `All (${VERIFIED_TAFSIR_SOURCES.length})`}
                </button>
                {ALL_TAFSIR_LANGS.map((langCode) => {
                  const count = VERIFIED_TAFSIR_SOURCES.filter((s) => s.lang === langCode).length;
                  const meta = TAFSIR_LANG_META[langCode];
                  return (
                    <button
                      key={langCode}
                      type="button"
                      onClick={() => setTafsirLangFilter(langCode)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                        tafsirLangFilter === langCode
                          ? 'bg-[#052e24] text-[#f0d99a] border-[#d6b36a]/50'
                          : dark
                          ? 'border-white/10 hover:bg-white/5'
                          : 'border-[#052e24]/15 hover:bg-[#f8f6f0]'
                      }`}
                    >
                      {meta.badge} ({num(count)})
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {visibleTafsirs.map((src) => {
                  const st = tafsirStats[src.id];
                  const isDownloading = tafsirProg?.sourceId === src.id;
                  const doneCount = isDownloading ? tafsirProg.done : st?.downloadedSurahs || 0;
                  const pct = Math.round((doneCount / 114) * 100);
                  const isBundled = src.sourceType === 'offline-tafhim';

                  return (
                    <div
                      key={src.id}
                      className={`rounded-2xl border p-3.5 space-y-2 ${cardSurface}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#d6b36a]/20 text-[#8a6a1f] dark:text-[#f0d99a] uppercase">
                              {TAFSIR_LANG_META[src.lang].badge}
                            </span>
                            {src.fromQuranMazid && (
                              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-emerald-600/12 text-emerald-700 dark:text-emerald-300">
                                QuranMazid
                              </span>
                            )}
                            <h4 className="font-bold text-sm truncate">{src.name}</h4>
                          </div>
                          <p className="text-[11px] opacity-65 truncate mt-0.5">{src.author}</p>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          {isBundled ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {bn ? 'বিল্ট-ইন অফলাইন' : 'Built-in'}
                            </span>
                          ) : st?.isComplete && !isDownloading ? (
                            <>
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {fmtSize(st.bytes)}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleDeleteTafsir(src.id)}
                                title={bn ? 'মুছে ফেলুন' : 'Delete offline copy'}
                                className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={!isOnline && !isDownloading}
                              onClick={() => void handleDownloadTafsir(src.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#052e24] text-[#f0d99a] text-[11px] font-bold hover:bg-[#0b4635] disabled:opacity-45 cursor-pointer"
                            >
                              {isDownloading ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span className="tabular-nums">
                                    {num(doneCount)}/{num(114)} · {bn ? 'বাতিল' : 'Stop'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Download className="w-3.5 h-3.5" />
                                  <span>
                                    {doneCount > 0
                                      ? bn
                                        ? `বাকি ডাউনলোড (${num(doneCount)}/১১৪)`
                                        : `Resume (${doneCount}/114)`
                                      : bn
                                      ? 'অফলাইন সেভ'
                                      : 'Save Offline'}
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {!isBundled && doneCount > 0 && (
                        <div className="space-y-1">
                          <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#0b4635] to-[#d6b36a] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] opacity-65 tabular-nums">
                            <span>
                              {bn ? `${num(doneCount)} / ১১৪ সূরা সংরক্ষিত (${num(pct)}%)` : `${doneCount} / 114 surahs (${pct}%)`}
                              {isDownloading && tafsirProg.failed > 0
                                ? bn
                                  ? ` · ${num(tafsirProg.failed)}টি পুনরায় চেষ্টা হচ্ছে`
                                  : ` · ${tafsirProg.failed} retrying`
                                : ''}
                            </span>
                            <span>{fmtSize(isDownloading ? tafsirProg.bytes : st?.bytes || 0)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'hadith' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => void handleDownloadAllHadith()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#052e24] text-[#f0d99a] text-xs font-bold hover:bg-[#0b4635] cursor-pointer"
                >
                  {hadithProg ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        {bn
                          ? `সেভ হচ্ছে (${num(hadithProg.done)}/${num(hadithProg.total)}) · বাতিল`
                          : `Saving (${hadithProg.done}/${hadithProg.total}) · Stop`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {bn ? 'সব ২৫টি হাদীস গ্রন্থ অফলাইনে সেভ করুন' : 'Save All 25 Books Offline'}
                      </span>
                    </>
                  )}
                </button>
                {hadithStats.cachedBooks > 0 && !hadithProg && (
                  <button
                    type="button"
                    onClick={() => void clearHadithOfflineCache().then(refreshAllStats)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-500/30 text-red-500 text-xs font-semibold hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{bn ? 'হাদীস ক্যাশ মুছুন' : 'Clear'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {hadithBooks.map((book) => {
                  const saved = hadithStats.cachedSlugs.includes(book.slug);
                  const busy = downloadingBookSlug === book.slug;
                  return (
                    <div
                      key={book.slug}
                      className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${cardSurface}`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{bn ? book.bn : book.en}</p>
                        <p className="text-[11px] opacity-65 tabular-nums">
                          {bn ? `${num(book.total)}টি হাদীস` : `${book.total} Hadiths`}
                        </p>
                      </div>
                      {saved ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {bn ? 'অফলাইন' : 'Saved'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDownloadSingleBook(book.slug)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#052e24] text-[#f0d99a] text-[11px] font-bold cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>{bn ? 'সেভ' : 'Save'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'audio' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs opacity-75 px-1">
                <span>
                  {bn
                    ? `${num(offlineAudioItems.length)}টি সূরা সংরক্ষিত`
                    : `${offlineAudioItems.length} surah(s) saved`}
                </span>
                <span className="font-bold tabular-nums">
                  {bn ? `মোট: ${formatAudioSize(audioTotalBytes)}` : `Total: ${formatAudioSize(audioTotalBytes)}`}
                </span>
              </div>

              {offlineAudioItems.length === 0 ? (
                <div className="py-10 text-center space-y-1.5 opacity-70 text-sm">
                  <p>
                    {bn
                      ? 'এখনও কোনো সূরার অডিও অফলাইনে সংরক্ষিত নেই।'
                      : 'No audio saved offline yet.'}
                  </p>
                  <p className="text-xs">
                    {bn
                      ? 'যেকোনো সূরা খুলে "অফলাইনে সেভ" বাটনে ক্লিক করে ডাউনলোড করুন।'
                      : 'Open any surah and tap "Save Offline" to download its audio.'}
                  </p>
                </div>
              ) : (
                offlineAudioItems.map((item) => (
                  <div
                    key={item.key}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${cardSurface}`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">
                        {item.surahNumber}. {item.surahName}
                      </p>
                      <p className="text-[11px] opacity-70 truncate">
                        {item.reciterName} ·{' '}
                        {item.mode === 'surah'
                          ? bn
                            ? 'পূর্ণ সূরা'
                            : 'Full Surah'
                          : bn
                          ? `${item.itemCount} আয়াত`
                          : `${item.itemCount} ayahs`}{' '}
                        · {formatAudioSize(item.totalSizeBytes)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onPlayOfflineAudio(item);
                          onClose();
                        }}
                        title={bn ? 'অফলাইনে চালান' : 'Play Offline'}
                        className="p-2 rounded-lg bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteOfflineAudio(item)}
                        title={bn ? 'মুছে ফেলুন' : 'Delete'}
                        className="p-2 rounded-lg hover:bg-red-500/15 text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={`shrink-0 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t ${
            dark ? 'bg-[#101b17] border-[#d6b36a]/20' : 'bg-[#f8f6f0] border-[#052e24]/10'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] text-sm font-bold cursor-pointer transition"
          >
            {bn ? 'সম্পন্ন / বন্ধ করুন' : 'Done / Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
