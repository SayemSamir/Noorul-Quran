import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  Headphones,
  Info,
  Languages,
  Layers,
  Loader2,
  Pause,
  Play,
  ScrollText,
  Search,
  Sparkles,
  Trash2,
  WholeWord,
  X,
} from 'lucide-react';
import { RECITERS } from '../data/reciters';
import {
  clearMushafOfflineCache,
  MUSHAF_TOTAL_PAGES,
  pauseMushafDownload,
  startOrResumeMushafDownload,
  useMushafDownloadState,
} from '../lib/mushafOffline';
import {
  deleteOfflineKeysByPrefix,
  listOfflineKeys,
  requestPersistentStorage,
  setOfflineValue,
} from '../lib/offlineStore';
import type { AppSettingsPrefs } from '../lib/quranCollections';
import { QURANIC_DUAS } from '../lib/quranicDuasData';
import { toBnDigits } from '../lib/quranMeta';
import { useDialogA11y } from '../lib/useDialogA11y';
import { ReciterAvatar } from './reciters/ReciterAvatar';
import { AndroidApkDownloadCard } from './AndroidApkDownloadCard';
import {
  deleteTranslationOffline,
  downloadFullTranslationOffline,
  getTranslationOfflineStats,
  loadSelectedTranslationIds,
  saveSelectedTranslationIds,
  TRANSLATION_CATALOG,
} from '../lib/quranTranslations';
import { loadTafhimDataset } from '../lib/tafhimData';
import { VERIFIED_TAFSIR_SOURCES } from '../lib/tafsirApi';
import {
  clearWbwOffline,
  downloadAllWbwOffline,
  getWbwOfflineStats,
} from '../lib/wordByWordApi';
import type { Reciter, UiLang } from '../types';
import type { MushafScriptMode } from './MushafView';
import type { OfflineCenterTab } from './OfflineCenterModal';

interface DownloadManagerViewProps {
  uiLang: UiLang;
  offlineAudioCount: number;
  primaryReciter: Reciter;
  onSelectReciter: (reciter: Reciter) => void;
  onOpenOfflineCenter: (tab: OfflineCenterTab) => void;
  onBack: () => void;
  appSettings?: AppSettingsPrefs;
  onChangeAppSettings?: (next: AppSettingsPrefs) => void;
  selectedTranslationIds?: string[];
  onChangeSelectedTranslationIds?: (ids: string[]) => void;
  onOpenMushaf?: (mode: MushafScriptMode) => void;
  initialSubView?: 'main' | 'translations' | 'mushaf' | 'qari';
}

const WBW_LANG_OPTIONS: Array<{
  code: AppSettingsPrefs['wbwLang'];
  nameBn: string;
  nameEn: string;
  native: string;
}> = [
  { code: 'bn', nameBn: 'বাংলা', nameEn: 'Bangla', native: 'বাংলা' },
  { code: 'en', nameBn: 'ইংরেজি', nameEn: 'English', native: 'English' },
  { code: 'de', nameBn: 'জার্মান', nameEn: 'German', native: 'Deutsch' },
  { code: 'hi', nameBn: 'হিন্দি', nameEn: 'Hindi', native: 'हिन्दी' },
  { code: 'id', nameBn: 'ইন্দোনেশিয়ান', nameEn: 'Indonesian', native: 'Bahasa Indonesia' },
  { code: 'ru', nameBn: 'রাশিয়ান', nameEn: 'Russian', native: 'Русский' },
  { code: 'ta', nameBn: 'তামিল', nameEn: 'Tamil', native: 'தமிழ்' },
  { code: 'tr', nameBn: 'তুর্কি', nameEn: 'Turkish', native: 'Türkçe' },
  { code: 'ur', nameBn: 'উর্দু', nameEn: 'Urdu', native: 'اردو' },
];

export function DownloadManagerView({
  uiLang,
  offlineAudioCount,
  primaryReciter,
  onSelectReciter,
  onOpenOfflineCenter,
  onBack,
  appSettings,
  onChangeAppSettings,
  selectedTranslationIds,
  onChangeSelectedTranslationIds,
  onOpenMushaf,
  initialSubView = 'main',
}: DownloadManagerViewProps) {
  const bn = uiLang === 'bn';
  const [subView, setSubView] = useState<'main' | 'translations' | 'mushaf'>(
    initialSubView === 'translations' || initialSubView === 'mushaf' ? initialSubView : 'main'
  );
  const [qariSheetOpen, setQariSheetOpen] = useState(initialSubView === 'qari');
  const [wbwLangSheetOpen, setWbwLangSheetOpen] = useState(false);
  const [qariQuery, setQariQuery] = useState('');

  // Dataset stats
  const [tafhimCount, setTafhimCount] = useState<number>(114);
  const [nuzulCount, setNuzulCount] = useState<number>(0);
  const [nuzulBusy, setNuzulBusy] = useState(false);
  const [nuzulProgress, setNuzulProgress] = useState<{ done: number; total: number } | null>(null);

  const [wbwCount, setWbwCount] = useState<number>(0);
  const [wbwBusy, setWbwBusy] = useState(false);
  const [wbwProgress, setWbwProgress] = useState<{ done: number; total: number } | null>(null);

  const [localSelectedTrIds, setLocalSelectedTrIds] = useState<string[]>(() =>
    selectedTranslationIds && selectedTranslationIds.length > 0
      ? selectedTranslationIds
      : loadSelectedTranslationIds()
  );
  const activeTrIds = selectedTranslationIds ?? localSelectedTrIds;

  const [trStats, setTrStats] = useState<Record<string, number>>({});
  const [trBusyId, setTrBusyId] = useState<string | null>(null);
  const [trProgress, setTrProgress] = useState<{ done: number; total: number } | null>(null);
  const mushafOffline = useMushafDownloadState();

  const abortRef = useRef<AbortController | null>(null);
  const wbwSheetRef = useRef<HTMLDivElement | null>(null);
  const qariSheetRef = useRef<HTMLDivElement | null>(null);
  const closeWbwSheet = React.useCallback(() => setWbwLangSheetOpen(false), []);
  const closeQariSheet = React.useCallback(() => setQariSheetOpen(false), []);

  useDialogA11y(wbwLangSheetOpen, wbwSheetRef, closeWbwSheet);
  useDialogA11y(qariSheetOpen, qariSheetRef, closeQariSheet);

  useEffect(() => {
    if (initialSubView === 'translations' || initialSubView === 'mushaf') {
      setSubView(initialSubView);
    } else if (initialSubView === 'qari') {
      setQariSheetOpen(true);
    }
  }, [initialSubView]);

  const refreshDatasetStats = async () => {
    try {
      const [tafsirKeys, wbwStats, ds] = await Promise.all([
        listOfflineKeys('tafsir_surahs'),
        getWbwOfflineStats(),
        loadTafhimDataset().catch(() => null),
      ]);
      setNuzulCount(tafsirKeys.filter((k) => k.startsWith('asbab:')).length);
      setWbwCount(wbwStats.downloadedSurahs);
      if (ds?.chapters?.length) setTafhimCount(ds.chapters.length);

      const statPairs = await Promise.all(
        TRANSLATION_CATALOG.map(async (ed) => {
          const st = await getTranslationOfflineStats(ed.id);
          return [ed.id, st.downloadedSurahs] as const;
        })
      );
      setTrStats(Object.fromEntries(statPairs));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void refreshDatasetStats();
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const filteredReciters = useMemo(() => {
    const q = qariQuery.trim().toLowerCase();
    if (!q) return RECITERS;
    return RECITERS.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.nameBn ?? '').toLowerCase().includes(q) ||
        r.arabicName.includes(q)
    );
  }, [qariQuery]);

  const handleDownloadAllNuzul = async () => {
    if (nuzulBusy) return;
    setNuzulBusy(true);
    void requestPersistentStorage();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const existing = new Set(
        (await listOfflineKeys('tafsir_surahs')).filter((k) => k.startsWith('asbab:'))
      );
      let done = existing.size;
      setNuzulProgress({ done, total: 114 });
      const todo: number[] = [];
      for (let s = 1; s <= 114; s++) {
        if (!existing.has(`asbab:${s}`)) todo.push(s);
      }
      const BATCH = 6;
      for (let i = 0; i < todo.length; i += BATCH) {
        if (ctrl.signal.aborted) break;
        const chunk = todo.slice(i, i + BATCH);
        await Promise.all(
          chunk.map(async (s) => {
            try {
              const wahidiRes = await fetch(
                `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/en-asbab-al-nuzul-by-al-wahidi/${s}.json`,
                { signal: ctrl.signal }
              ).catch(() => null);
              const res =
                wahidiRes && wahidiRes.ok
                  ? wahidiRes
                  : await fetch(
                      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ar-tafsir-muyassar/${s}.json`,
                      { signal: ctrl.signal }
                    );
              if (res.ok) {
                const json = (await res.json()) as {
                  ayahs?: Array<{ ayah: number; text: string }>;
                };
                const list = (json.ayahs ?? []).filter(
                  (a) => typeof a.text === 'string' && a.text.trim().length > 20
                );
                if (list.length > 0) {
                  await setOfflineValue('tafsir_surahs', `asbab:${s}`, list);
                }
              }
            } catch {
              // continue
            } finally {
              done += 1;
              setNuzulProgress({ done: Math.min(114, done), total: 114 });
            }
          })
        );
      }
      await refreshDatasetStats();
    } finally {
      setNuzulBusy(false);
      setNuzulProgress(null);
    }
  };

  const handleClearNuzul = async () => {
    await deleteOfflineKeysByPrefix('tafsir_surahs', 'asbab:');
    await refreshDatasetStats();
  };

  const handleDownloadAllWbw = async () => {
    if (wbwBusy) return;
    setWbwBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      await downloadAllWbwOffline((p) => setWbwProgress(p), ctrl.signal);
      await refreshDatasetStats();
    } finally {
      setWbwBusy(false);
      setWbwProgress(null);
    }
  };

  const handleClearWbw = async () => {
    await clearWbwOffline();
    await refreshDatasetStats();
  };

  const toggleTranslationSelection = (id: string) => {
    const exists = activeTrIds.includes(id);
    if (exists && activeTrIds.length <= 1) return;
    const next = exists ? activeTrIds.filter((x) => x !== id) : [...activeTrIds, id];
    setLocalSelectedTrIds(next);
    saveSelectedTranslationIds(next);
    onChangeSelectedTranslationIds?.(next);
  };

  const handleDownloadTranslation = async (editionId: string) => {
    if (trBusyId) return;
    setTrBusyId(editionId);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      await downloadFullTranslationOffline(
        editionId,
        (p) => setTrProgress(p),
        ctrl.signal
      );
      await refreshDatasetStats();
    } finally {
      setTrBusyId(null);
      setTrProgress(null);
    }
  };

  const handleDeleteTranslation = async (editionId: string) => {
    await deleteTranslationOffline(editionId);
    await refreshDatasetStats();
  };

  const currentWbwLang = appSettings?.wbwLang ?? 'bn';
  const currentWbwMeta = WBW_LANG_OPTIONS.find((w) => w.code === currentWbwLang) ?? WBW_LANG_OPTIONS[0];

  /* Sub-view: Translations Manager */
  if (subView === 'translations') {
    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-10">
        <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center justify-between gap-2 border-b border-[var(--nq-border)]/70">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSubView('main')}
              aria-label={bn ? 'ফিরে যান' : 'Back'}
              className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold font-bengali text-[var(--nq-text)]">
                {bn ? 'অনুবাদ ডাউনলোড ও নির্বাচন' : 'Translations Manager'}
              </h1>
              <p className="text-[11px] font-bengali text-[var(--nq-muted)]">
                {bn
                  ? `নির্বাচিত: ${toBnDigits(activeTrIds.length)}টি অনুবাদ · অফলাইনে সংরক্ষণ করুন`
                  : `Selected: ${activeTrIds.length} · Download 114 surahs offline`}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {TRANSLATION_CATALOG.map((ed) => {
            const isSelected = activeTrIds.includes(ed.id);
            const savedCount = trStats[ed.id] ?? 0;
            const isComplete = savedCount >= 114;
            const isBusy = trBusyId === ed.id;

            return (
              <div
                key={ed.id}
                className={`p-4 rounded-2xl border transition-colors ${
                  isSelected
                    ? 'bg-[var(--nq-sand)] border-[var(--nq-brand)]/45'
                    : 'bg-[var(--nq-surface)] border-[var(--nq-border)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleTranslationSelection(ed.id)}
                    className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[var(--nq-brand)] border-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                          : 'border-[var(--nq-muted)]/45'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold font-bengali text-[var(--nq-text)] truncate">
                        {bn ? ed.nameBn : ed.nameEn}
                      </p>
                      <p className="text-xs font-bengali text-[var(--nq-muted)] truncate mt-0.5">
                        {bn ? ed.translatorBn : ed.translatorEn} · ~{ed.approxSizeMb} MB
                      </p>
                      <p className="text-[11px] font-semibold font-bengali text-[var(--nq-brand)] mt-1">
                        {isBusy && trProgress
                          ? bn
                            ? `ডাউনলোড হচ্ছে: ${toBnDigits(trProgress.done)}/${toBnDigits(trProgress.total)} সূরা`
                            : `Downloading: ${trProgress.done}/${trProgress.total} surahs`
                          : isComplete
                          ? bn
                            ? '১১৪/১১৪ সূরা অফলাইন সম্পন্ন'
                            : '114/114 Surahs Offline Ready'
                          : savedCount > 0
                          ? bn
                            ? `${toBnDigits(savedCount)}/১১৪ সূরা ক্যাশড`
                            : `${savedCount}/114 surahs cached`
                          : bn
                          ? 'অফলাইন ডাউনলোডের জন্য প্রস্তুত'
                          : 'Available for offline download'}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isBusy ? (
                      <button
                        type="button"
                        onClick={() => abortRef.current?.abort()}
                        className="h-9 px-3 rounded-xl bg-[var(--nq-bg)] border border-[var(--nq-border)] text-xs font-bold font-bengali inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--nq-brand)]" />
                        <span>{bn ? 'থামুন' : 'Stop'}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleDownloadTranslation(ed.id)}
                          className={`h-9 px-3 rounded-xl text-xs font-bold font-bengali inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            isComplete
                              ? 'bg-emerald-700/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] hover:bg-[var(--nq-brand-deep)]'
                          }`}
                        >
                          {isComplete ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{bn ? 'সংরক্ষিত' : 'Saved'}</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>{bn ? 'ডাউনলোড' : 'Download'}</span>
                            </>
                          )}
                        </button>
                        {savedCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteTranslation(ed.id)}
                            aria-label={bn ? 'অফলাইন মুছুন' : 'Delete offline'}
                            className="w-9 h-9 rounded-xl bg-[var(--nq-bg)] border border-[var(--nq-border)] text-[var(--nq-muted)] hover:text-red-600 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  /* Sub-view: Mushaf Scripts Carousel */
  if (subView === 'mushaf') {
    const scripts: Array<{
      mode: MushafScriptMode;
      titleBn: string;
      titleEn: string;
      descBn: string;
      descEn: string;
      badgeBn: string;
      badgeEn: string;
      fontClass: string;
    }> = [
      {
        mode: 'noorani',
        titleBn: 'নূরানী মুসহাফ',
        titleEn: 'Noorani Mushaf',
        descBn: 'বড় ও স্পষ্ট ইন্দোপাক-নূরানী হরফ, ৬০৪ পৃষ্ঠার ধারাবাহিক পাঠ',
        descEn: 'Clear bold script optimized for effortless 604-page recitation',
        badgeBn: 'ইন্দোপাক / নূরানী',
        badgeEn: 'IndoPak Style',
        fontClass: 'font-arabic text-3xl leading-[2.45]',
      },
      {
        mode: 'hafezi',
        titleBn: '১৫ লাইন হাফেজী মুসহাফ',
        titleEn: '15-Line Hafezi Mushaf',
        descBn: 'হিফযের শিক্ষার্থীদের জন্য প্রচলিত ১৫-লাইন পৃষ্ঠা বিন্যাস',
        descEn: 'Classic 15-line per page layout structured for memorization',
        badgeBn: 'হাফেজী স্ট্যান্ডার্ড',
        badgeEn: '15-Line Hifz',
        fontClass: 'font-arabic text-2xl leading-[2.3]',
      },
      {
        mode: 'madani',
        titleBn: 'মাদানী মুসহাফ',
        titleEn: 'Madani Mushaf',
        descBn: 'কিং ফাহাদ কমপ্লেক্সের মার্জিত নাসখ ও স্পষ্ট তাশকীল স্টাইল',
        descEn: 'Crisp Madani printing style with clear diacritics',
        badgeBn: 'মাদানী নাসখ',
        badgeEn: 'Madani Naskh',
        fontClass: 'font-arabic text-2xl leading-[2.35]',
      },
      {
        mode: 'uthmani',
        titleBn: 'উসমানী স্ক্রিপ্ট',
        titleEn: 'Uthmani Script',
        descBn: 'ধ্রুপদী উসমানী রসমূল খত ও সনাতনী আয়াত চিহ্নসহ পাঠ',
        descEn: 'Authentic Uthmani orthography with traditional verse markers',
        badgeBn: 'উসমানী খত',
        badgeEn: 'Uthmani Classical',
        fontClass: 'font-arabic text-2xl leading-[2.3]',
      },
    ];

    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-10">
        <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center gap-2 border-b border-[var(--nq-border)]/70">
          <button
            type="button"
            onClick={() => setSubView('main')}
            aria-label={bn ? 'ফিরে যান' : 'Back'}
            className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold font-bengali text-[var(--nq-text)]">
              {bn ? 'মুসহাফ ভিউ ও স্ক্রিপ্ট' : 'Mushaf View & Scripts'}
            </h1>
            <p className="text-[11px] font-bengali text-[var(--nq-muted)]">
              {bn ? 'যেকোনো স্ক্রিপ্ট বেছে সরাসরি ৬০৪ পৃষ্ঠার মুসহাফ পড়ুন বা অফলাইনে সংরক্ষণ করুন' : 'Choose a script or download all 604 pages for offline reading'}
            </p>
          </div>
        </div>

        {/* Dedicated 604-Page Batch Offline Pack Card */}
        <div className="p-4 sm:p-5 rounded-3xl bg-[var(--nq-sand)] border border-[var(--nq-border)] space-y-3 font-bengali">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[var(--nq-text)]">
                {bn ? 'সম্পূর্ণ ৬০৪ পৃষ্ঠা মুসহাফ (অফলাইন)' : 'Complete 604-Page Mushaf (Offline)'}
              </h2>
              <p className="text-xs text-[var(--nq-muted)]">
                {mushafOffline.cachedPages >= MUSHAF_TOTAL_PAGES
                  ? bn
                    ? '৬০৪ / ৬০৪ পৃষ্ঠা অফলাইনে সংরক্ষিত — সব স্ক্রিপ্ট ইন্টারনেট ছাড়াই চলবে'
                    : '604 / 604 pages saved offline — works without internet across all scripts'
                  : bn
                  ? `সংরক্ষিত: ${toBnDigits(mushafOffline.cachedPages)} / ৬০৪ পৃষ্ঠা (${toBnDigits(Math.round((mushafOffline.cachedPages / MUSHAF_TOTAL_PAGES) * 100))}%)`
                  : `Saved: ${mushafOffline.cachedPages} / 604 pages (${Math.round((mushafOffline.cachedPages / MUSHAF_TOTAL_PAGES) * 100)}%)`}
                {mushafOffline.quotaBytes > 0 && (
                  <>
                    {' · '}
                    <span className="tabular-nums">
                      {(mushafOffline.usageBytes / (1024 * 1024)).toFixed(1)} MB /{' '}
                      {(mushafOffline.quotaBytes / (1024 * 1024)).toFixed(0)} MB
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {mushafOffline.status === 'downloading' ? (
                <button
                  type="button"
                  onClick={pauseMushafDownload}
                  className="h-10 px-4 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs font-bold text-[var(--nq-brand)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                  <span>{bn ? 'বিরতি দিন' : 'Pause'}</span>
                </button>
              ) : mushafOffline.cachedPages < MUSHAF_TOTAL_PAGES ? (
                <button
                  type="button"
                  onClick={() => void startOrResumeMushafDownload()}
                  className="h-10 px-4 rounded-xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {mushafOffline.cachedPages > 0 ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    {mushafOffline.cachedPages > 0
                      ? bn
                        ? 'বাকিগুলো ডাউনলোড'
                        : 'Resume Download'
                      : bn
                      ? 'সব ৬০৪ পৃষ্ঠা ডাউনলোড'
                      : 'Download All 604'}
                  </span>
                </button>
              ) : (
                <span className="px-3 py-1.5 rounded-xl bg-emerald-700/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  {bn ? 'সম্পন্ন' : 'Saved'}
                </span>
              )}

              {mushafOffline.cachedPages > 0 && mushafOffline.status !== 'downloading' && (
                <button
                  type="button"
                  onClick={() => void clearMushafOfflineCache()}
                  aria-label={bn ? 'ক্যাশ মুছুন' : 'Clear cache'}
                  className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-[var(--nq-muted)] hover:text-red-600 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="h-2 rounded-full bg-[var(--nq-surface)] overflow-hidden">
            <div
              className="h-full bg-[var(--nq-brand)] transition-all duration-300"
              style={{ width: `${Math.round((mushafOffline.cachedPages / MUSHAF_TOTAL_PAGES) * 100)}%` }}
            />
          </div>

          {mushafOffline.storageWarning && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {bn
                ? 'সতর্কতা: ডিভাইস স্টোরেজে ফাঁকা জায়গা কম।'
                : 'Low available storage space detected on this device.'}
            </p>
          )}
          {mushafOffline.errorMessage === 'offline' && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {bn
                ? 'ইন্টারনেট সংযোগ চালু করে ডাউনলোড শুরু বা রিজিউম করুন।'
                : 'Please reconnect to the internet to start or resume downloading.'}
            </p>
          )}
          {mushafOffline.errorMessage === 'partial' && mushafOffline.failedPages.length > 0 && (
            <p className="text-xs text-[var(--nq-muted)]">
              {bn
                ? `${toBnDigits(mushafOffline.failedPages.length)}টি পৃষ্ঠা বাকি আছে — পুনরায় চেষ্টা করতে "বাকিগুলো ডাউনলোড" চাপুন।`
                : `${mushafOffline.failedPages.length} pages failed — tap Resume Download to retry missing pages.`}
            </p>
          )}
        </div>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 -mx-3 px-3 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2">
          {scripts.map((sc) => (
            <div
              key={sc.mode}
              className="snap-center shrink-0 w-[85vw] sm:w-auto rounded-3xl bg-[var(--nq-surface)] border border-[var(--nq-border)] p-5 flex flex-col justify-between space-y-4 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold font-bengali text-[var(--nq-text)]">
                    {bn ? sc.titleBn : sc.titleEn}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--nq-sand)] text-[11px] font-bold font-bengali text-[var(--nq-brand)]">
                    {bn ? sc.badgeBn : sc.badgeEn}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-[var(--nq-bg)] border border-[var(--nq-border)]/80 text-center space-y-2">
                  <p dir="rtl" lang="ar" className={`${sc.fontClass} text-[var(--nq-text)]`}>
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾
                  </p>
                </div>

                <p className="text-xs font-bengali text-[var(--nq-muted)] leading-relaxed">
                  {bn ? sc.descBn : sc.descEn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (onOpenMushaf) onOpenMushaf(sc.mode);
                  else onOpenOfflineCenter('overview');
                }}
                className="w-full min-h-[46px] rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{bn ? 'খুলুন ও পড়ুন' : 'Open & Read'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* Main Download Manager View */
  const moreRows = [
    {
      id: 'translation',
      label: bn
        ? `অনুবাদ (${toBnDigits(activeTrIds.length)}টি নির্বাচিত)`
        : `Translations (${activeTrIds.length} active)`,
      icon: <Languages className="w-5 h-5" />,
      onClick: () => setSubView('translations'),
    },
    {
      id: 'tafsir',
      label: bn
        ? `তাফসীর (${toBnDigits(VERIFIED_TAFSIR_SOURCES.length)}টি · ৬ ভাষা)`
        : `Tafsir (${VERIFIED_TAFSIR_SOURCES.length} · 6 langs)`,
      icon: <BookOpen className="w-5 h-5" />,
      onClick: () => onOpenOfflineCenter('tafsir'),
    },
    {
      id: 'wbw-lang',
      label: bn
        ? `শব্দে শব্দে ভাষা (${currentWbwMeta.nameBn})`
        : `Word by Word (${currentWbwMeta.nameEn})`,
      icon: <WholeWord className="w-5 h-5" />,
      onClick: () => setWbwLangSheetOpen(true),
    },
    {
      id: 'hadith',
      label: bn ? 'হাদীস শরীফ (২৫টি কিতাব)' : 'Hadith Collection (25 Books)',
      icon: <ScrollText className="w-5 h-5" />,
      onClick: () => onOpenOfflineCenter('hadith'),
    },
    {
      id: 'audio',
      label: bn
        ? `অডিও ডাউনলোড (${toBnDigits(offlineAudioCount)}টি)`
        : `Audio Downloads (${offlineAudioCount})`,
      icon: <Headphones className="w-5 h-5" />,
      onClick: () => onOpenOfflineCenter('audio'),
    },
    {
      id: 'qari',
      label: bn ? `কারী নির্বাচন (${toBnDigits(RECITERS.length)} জন)` : `Select Reciter (${RECITERS.length})`,
      icon: <Headphones className="w-5 h-5" />,
      onClick: () => setQariSheetOpen(true),
    },
    {
      id: 'mushaf',
      label: bn
        ? `মুসহাফ ভিউ ও ৬০৪ পৃষ্ঠা (${toBnDigits(mushafOffline.cachedPages)}/৬০৪)`
        : `Mushaf 604 Pages (${mushafOffline.cachedPages}/604)`,
      icon: <Layers className="w-5 h-5" />,
      onClick: () => setSubView('mushaf'),
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-10">
      <div className="sticky top-0 z-10 -mx-3 px-3 py-3 md:mx-0 md:px-0 bg-[var(--nq-bg)] flex items-center gap-2 border-b border-[var(--nq-border)]/70">
        <button
          type="button"
          onClick={onBack}
          aria-label={bn ? 'ফিরে যান' : 'Back'}
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold font-bengali text-[var(--nq-text)]">
          {bn ? 'ডাউনলোড ম্যানেজার' : 'Download Manager'}
        </h1>
      </div>

      <div className="space-y-4">
        <AndroidApkDownloadCard uiLang={uiLang} />
      </div>

      {/* Top 4 Downloadable & Offline-Ready Core Dataset Cards */}
      <div className="space-y-3">
        {/* 1. Quranic Duas (Always Offline Bundled) */}
        <div className="w-full p-4 rounded-2xl bg-[var(--nq-sand)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold font-bengali text-[var(--nq-text)] truncate">
                {bn ? 'কুরআনিক দোয়া' : 'Quranic Duas'}
              </p>
              <p className="text-xs font-bengali text-[var(--nq-muted)] truncate mt-0.5">
                {bn
                  ? `${toBnDigits(QURANIC_DUAS.length)}টি প্রামাণিক কুরআনিক দোয়া · অফলাইনে প্রস্তুত`
                  : `${QURANIC_DUAS.length} verified Quranic Duas · Ready offline`}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-700/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold font-bengali inline-flex items-center gap-1 shrink-0">
            <Check className="w-3.5 h-3.5" />
            {bn ? 'অফলাইন' : 'Ready'}
          </span>
        </div>

        {/* 2. Quran Info (Tafhim 114 chapter introductions) */}
        <div className="w-full p-4 rounded-2xl bg-[var(--nq-sand)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold font-bengali text-[var(--nq-text)] truncate">
                {bn ? 'কুরআনের তথ্য' : 'Quran Info'}
              </p>
              <p className="text-xs font-bengali text-[var(--nq-muted)] truncate mt-0.5">
                {bn
                  ? `${toBnDigits(tafhimCount)} সূরার পরিচিতি ও শানে তাফহীম · অফলাইনে প্রস্তুত`
                  : `${tafhimCount} Surah introductions · Ready offline`}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-700/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold font-bengali inline-flex items-center gap-1 shrink-0">
            <Check className="w-3.5 h-3.5" />
            {bn ? 'অফলাইন' : 'Ready'}
          </span>
        </div>

        {/* 3. Shaan-e-Nuzul (114-surah offline cache) */}
        <div className="w-full p-4 rounded-2xl bg-[var(--nq-sand)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold font-bengali text-[var(--nq-text)] truncate">
                {bn ? 'শানে নুযূল' : 'Shaan-e-Nuzul'}
              </p>
              <p className="text-xs font-bengali text-[var(--nq-muted)] truncate mt-0.5">
                {nuzulBusy && nuzulProgress
                  ? bn
                    ? `সংরক্ষণ চলছে: ${toBnDigits(nuzulProgress.done)}/${toBnDigits(nuzulProgress.total)} সূরা`
                    : `Saving: ${nuzulProgress.done}/${nuzulProgress.total} surahs`
                  : nuzulCount >= 114
                  ? bn
                    ? '১১৪/১১৪ সূরা অফলাইনে সংরক্ষিত'
                    : '114/114 Surahs Saved Offline'
                  : bn
                  ? `${toBnDigits(nuzulCount)}/১১৪ সূরা ক্যাশড (আসবাবুন নুযূল)`
                  : `${nuzulCount}/114 surahs cached (Al-Wahidi)`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {nuzulBusy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="h-9 px-3 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs font-bold font-bengali inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--nq-brand)]" />
                <span>{bn ? 'থামুন' : 'Stop'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleDownloadAllNuzul()}
                  className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] hover:bg-[var(--nq-bg)] text-[var(--nq-brand)] flex items-center justify-center cursor-pointer"
                  aria-label={bn ? 'শানে নুযূল ডাউনলোড' : 'Download Shaan-e-Nuzul'}
                >
                  {nuzulCount >= 114 ? (
                    <Check className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Download className="w-5 h-5" />
                  )}
                </button>
                {nuzulCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearNuzul()}
                    aria-label={bn ? 'মুছুন' : 'Delete'}
                    className="w-9 h-9 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-muted)] hover:text-red-600 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* 4. Grammar / Word-by-Word Database (114-surah offline cache) */}
        <div className="w-full p-4 rounded-2xl bg-[var(--nq-sand)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-brand)] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold font-bengali text-[var(--nq-text)] truncate">
                {bn ? 'গ্র্যামার ডেটাবেস (WBW)' : 'Grammar & WBW Database'}
              </p>
              <p className="text-xs font-bengali text-[var(--nq-muted)] truncate mt-0.5">
                {wbwBusy && wbwProgress
                  ? bn
                    ? `ডাউনলোড চলছে: ${toBnDigits(wbwProgress.done)}/${toBnDigits(wbwProgress.total)} সূরা`
                    : `Downloading: ${wbwProgress.done}/${wbwProgress.total} surahs`
                  : wbwCount >= 114
                  ? bn
                    ? '১১৪/১১৪ সূরার শব্দে শব্দে অর্থ অফলাইন'
                    : '114/114 Surahs Word-by-Word Offline'
                  : bn
                  ? `${toBnDigits(wbwCount)}/১১৪ সূরার শব্দার্থ ও রুট সংরক্ষিত`
                  : `${wbwCount}/114 surahs word data cached`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {wbwBusy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="h-9 px-3 rounded-xl bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs font-bold font-bengali inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--nq-brand)]" />
                <span>{bn ? 'থামুন' : 'Stop'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleDownloadAllWbw()}
                  className="w-10 h-10 rounded-xl bg-[var(--nq-surface)] hover:bg-[var(--nq-bg)] text-[var(--nq-brand)] flex items-center justify-center cursor-pointer"
                  aria-label={bn ? 'WBW ডাউনলোড' : 'Download WBW'}
                >
                  {wbwCount >= 114 ? (
                    <Check className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Download className="w-5 h-5" />
                  )}
                </button>
                {wbwCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearWbw()}
                    aria-label={bn ? 'মুছুন' : 'Delete'}
                    className="w-9 h-9 rounded-xl bg-[var(--nq-surface)] text-[var(--nq-muted)] hover:text-red-600 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* আরও ডাউনলোড */}
      <div className="space-y-2.5 pt-2">
        <h2 className="text-base font-bold font-bengali text-[var(--nq-text)]">
          {bn ? 'আরও ডাউনলোড' : 'More Downloads'}
        </h2>
        <div className="space-y-2.5">
          {moreRows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={row.onClick}
              className="w-full min-h-[58px] px-4 py-3 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <span className="text-[var(--nq-brand)] shrink-0">{row.icon}</span>
                <span className="text-[15px] font-bold font-bengali text-[var(--nq-text)] truncate">
                  {row.label}
                </span>
              </span>
              <ChevronRight className="w-5 h-5 text-[var(--nq-brand)]/70 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {/* 9-Language Word-by-Word Bottom Sheet */}
      {wbwLangSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? 'শব্দে শব্দে ভাষা নির্বাচন' : 'Word-by-Word Language'}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setWbwLangSheetOpen(false)}
            className="absolute inset-0 bg-black/50 cursor-pointer"
          />
          <div
            ref={wbwSheetRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-md max-h-[82dvh] rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[var(--nq-sand)]/85 border-b border-[var(--nq-border)] flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {bn ? 'শব্দে শব্দে ভাষা নির্বাচন' : 'Word-by-Word Language'}
              </h3>
              <button
                type="button"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setWbwLangSheetOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {WBW_LANG_OPTIONS.map((opt) => {
                const active = opt.code === currentWbwLang;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      if (appSettings && onChangeAppSettings) {
                        onChangeAppSettings({ ...appSettings, wbwLang: opt.code });
                      }
                      setWbwLangSheetOpen(false);
                    }}
                    className={`w-full px-4 py-3 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--nq-sand)] border border-[var(--nq-brand)]/40'
                        : 'hover:bg-[var(--nq-sand)]/55 border border-transparent'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold font-bengali text-[var(--nq-text)]">
                        {bn ? opt.nameBn : opt.nameEn}
                      </p>
                      <p className="text-xs text-[var(--nq-muted)]">{opt.native}</p>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[var(--nq-brand)] border-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                          : 'border-[var(--nq-muted)]/40'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Qari Picker Sheet */}
      {qariSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={bn ? `কারী নির্বাচন করুন (${toBnDigits(RECITERS.length)} জন)` : `Select Reciter (${RECITERS.length})`}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={bn ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setQariSheetOpen(false)}
            className="absolute inset-0 bg-black/50 cursor-pointer"
          />
          <div
            ref={qariSheetRef}
            className="nq-sheet-up relative z-10 w-full md:max-w-lg max-h-[84dvh] rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[var(--nq-sand)]/85 border-b border-[var(--nq-border)] flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {bn ? `কারী নির্বাচন করুন (${toBnDigits(RECITERS.length)} জন)` : `Select Reciter (${RECITERS.length})`}
              </h3>
              <button
                type="button"
                aria-label={bn ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setQariSheetOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 border-b border-[var(--nq-border)]/70">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--nq-muted)]" />
                <input
                  type="text"
                  value={qariQuery}
                  onChange={(e) => setQariQuery(e.target.value)}
                  placeholder={bn ? 'কারীর নাম লিখুন...' : 'Search reciter name...'}
                  className="w-full h-10 pl-10 pr-4 rounded-full bg-[var(--nq-sand)] text-sm font-bengali outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {filteredReciters.map((r) => {
                const active = r.id === primaryReciter.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onSelectReciter(r);
                      setQariSheetOpen(false);
                    }}
                    className={`w-full p-3 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--nq-sand)] border border-[var(--nq-brand)]/40'
                        : 'hover:bg-[var(--nq-sand)]/55 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ReciterAvatar
                        src={r.image}
                        name={r.name}
                        className="w-11 h-11 rounded-full border border-[var(--nq-border)]"
                        textClassName="text-xs font-semibold"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold font-bengali text-[var(--nq-text)] truncate">
                          {bn ? r.nameBn || r.name : r.name}
                        </p>
                        <p className="text-xs text-[var(--nq-muted)] truncate">
                          {r.style} · {r.arabicName}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[var(--nq-brand)] border-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                          : 'border-[var(--nq-muted)]/40'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
