import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Headphones,
  HelpCircle,
  ChevronDown,
  Languages,
  Library,
  Menu,
  Moon,
  MoonStar,
  ScrollText,
  Search,
  Sun,
  Trash2,
  Play,
} from 'lucide-react';
import { AppDrawer } from './components/AppDrawer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { HadithView, prefetchHadithData } from './components/HadithView';
import { IslamicLifestyleView } from './features/islamic-lifestyle/IslamicLifestyleView';
import { PrayerAlertMonitor } from './features/islamic-lifestyle/shared/PrayerAlertMonitor';
import { Footer } from './components/Footer';
import { INFO_GROUPS, INFO_PAGES } from './lib/infoCenterData';
import { InfoModal } from './components/InfoModal';
import { LibraryView } from './components/LibraryView';
import { OfflineAudioManagerModal } from './components/OfflineAudioManagerModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuranReader } from './components/QuranReader';
import { RecitersView } from './components/RecitersView';
import { SurahDirectoryView } from './components/SurahDirectoryView';
import { DEFAULT_PRIMARY_RECITER, DEFAULT_SECONDARY_RECITER, RECITERS } from './data/reciters';
import {
  buildAyahAudioKey,
  buildSurahAudioKey,
  buildSurahMetaKey,
  deleteOfflineSurah,
  fetchAudioViaProxy,
  getOfflineAudioBlob,
  listOfflineSurahMeta,
  saveOfflineAudioBlob,
  saveOfflineSurahMeta,
  type OfflineSurahMeta,
} from './lib/offlineAudio';
import {
  fetchSurahAyahs,
  fetchSurahList,
  getAyahAudioUrl,
  resolveSurahAudioUrl,
} from './lib/quranApi';
import { loadReadingPrefs, saveReadingPrefs, type ReadingPrefs } from './lib/readingPrefs';
import type {
  AppTab,
  AyahItem,
  Bookmark as BookmarkType,
  ReadingTheme,
  Reciter,
  SurahSummary,
  UiLang,
} from './types';

const STORAGE_BOOKMARKS = 'noorul_quran_bookmarks_v1';
const STORAGE_PREFS = 'noorul_quran_prefs_v1';

export default function App() {
  const [tab, setTab] = useState<AppTab>('quran');
  const [uiLang, setUiLang] = useState<UiLang>('bn');
  const [theme, setTheme] = useState<ReadingTheme>('light');
  const [arabicSize, setArabicSize] = useState<number>(30);

  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<SurahSummary | null>(null);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [loadingSurah, setLoadingSurah] = useState(true);
  const [surahError, setSurahError] = useState<string | null>(null);

  const [primaryReciter, setPrimaryReciter] = useState<Reciter>(DEFAULT_PRIMARY_RECITER);
  const [secondaryReciter, setSecondaryReciter] = useState<Reciter>(DEFAULT_SECONDARY_RECITER);
  const [activeSlot, setActiveSlot] = useState<'primary' | 'secondary'>('primary');
  const [audioMode, setAudioMode] = useState<'ayah' | 'surah'>('ayah');
  const [playerVisible, setPlayerVisible] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quranViewMode, setQuranViewMode] = useState<'directory' | 'reader'>('reader');
  const [playingSurah, setPlayingSurah] = useState<SurahSummary | null>(null);
  const [activeAyahNumber, setActiveAyahNumber] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [repeatOne, setRepeatOne] = useState(false);

  const [readingPrefs, setReadingPrefs] = useState<ReadingPrefs>(() => loadReadingPrefs());
  const [offlineItems, setOfflineItems] = useState<OfflineSurahMeta[]>([]);
  const [offlineManagerOpen, setOfflineManagerOpen] = useState(false);
  const [offlineDownloading, setOfflineDownloading] = useState(false);
  const [offlineProgress, setOfflineProgress] = useState<{ done: number; total: number } | null>(null);
  const [playingFromOffline, setPlayingFromOffline] = useState(false);
  const [activeInfoPage, setActiveInfoPage] = useState<string | null>(null);
  const [heroSearch, setHeroSearch] = useState('');

  const [bookmarks, setBookmarks] = useState<BookmarkType[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_BOOKMARKS);
      return raw ? (JSON.parse(raw) as BookmarkType[]) : [];
    } catch {
      return [];
    }
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const activeReciter = activeSlot === 'primary' ? primaryReciter : secondaryReciter;
  const dark = theme === 'dark';

  // Load saved preferences once
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS);
      if (!raw) return;
      const p = JSON.parse(raw) as {
        uiLang?: UiLang;
        theme?: ReadingTheme;
        arabicSize?: number;
        primaryId?: string;
        secondaryId?: string;
      };
      if (p.uiLang) setUiLang(p.uiLang);
      if (p.theme) setTheme(p.theme);
      if (p.arabicSize) setArabicSize(p.arabicSize);
      const pr = RECITERS.find((r) => r.id === p.primaryId);
      const sr = RECITERS.find((r) => r.id === p.secondaryId);
      if (pr) setPrimaryReciter(pr);
      if (sr) setSecondaryReciter(sr);
    } catch {
      // ignore corrupted storage
    }
  }, []);

  // Persist preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_PREFS,
        JSON.stringify({
          uiLang,
          theme,
          arabicSize,
          primaryId: primaryReciter.id,
          secondaryId: secondaryReciter.id,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [uiLang, theme, arabicSize, primaryReciter.id, secondaryReciter.id]);

  // Sync Tailwind dark:* utilities with the active app theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Persist bookmarks
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify(bookmarks));
    } catch {
      // ignore quota errors
    }
  }, [bookmarks]);

  // Persist reading & font customization preferences
  useEffect(() => {
    saveReadingPrefs(readingPrefs);
  }, [readingPrefs]);

  // Refresh saved offline audio list on mount
  const refreshOfflineItems = useCallback(async () => {
    const items = await listOfflineSurahMeta();
    setOfflineItems(items);
  }, []);

  useEffect(() => {
    void refreshOfflineItems();
    return () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, [refreshOfflineItems]);

  // Load 114 surahs on mount
  useEffect(() => {
    fetchSurahList()
      .then((list) => {
        setSurahs(list);
        setSelectedSurah(list[0] ?? null);
        setPlayingSurah(list[0] ?? null);
      })
      .catch(() => {
        setSurahError('Could not load the Quran directory. Please check your internet connection.');
        setLoadingSurah(false);
      });
  }, []);

  // Silently warm Hadith metadata & Bukhari Ch.1 in the background so opening Hadith is instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      prefetchHadithData();
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Load ayahs when selectedSurah changes
  useEffect(() => {
    if (!selectedSurah) return;
    let active = true;
    setLoadingSurah(true);
    setSurahError(null);
    fetchSurahAyahs(selectedSurah.number)
      .then((list) => {
        if (active) setAyahs(list);
      })
      .catch(() => {
        if (active) setSurahError(`Failed to load Surah ${selectedSurah.englishName}.`);
      })
      .finally(() => {
        if (active) setLoadingSurah(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSurah]);

  const startAudioSrc = useCallback(
    async (src: string, offlineKey?: string) => {
      const el = audioRef.current;
      if (!el) return;
      setAudioError(null);
      setAudioLoading(true);
      setPlayerVisible(true);

      let finalSrc = src;
      let usedOffline = false;

      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }

      if (offlineKey) {
        const blob = await getOfflineAudioBlob(offlineKey);
        if (blob) {
          const objUrl = URL.createObjectURL(blob);
          activeObjectUrlRef.current = objUrl;
          finalSrc = objUrl;
          usedOffline = true;
        }
      }

      setPlayingFromOffline(usedOffline);
      el.src = finalSrc;
      el.playbackRate = playbackRate;
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        setAudioError(
          uiLang === 'bn'
            ? usedOffline
              ? 'অফলাইন অডিও চালু করা যায়নি।'
              : 'অডিও চালু করা যায়নি — অন্য কারী চেষ্টা করুন।'
            : usedOffline
            ? 'Could not play offline audio.'
            : 'Playback unavailable — try another reciter.'
        );
      } finally {
        setAudioLoading(false);
      }
    },
    [playbackRate, uiLang]
  );

  const playAyahWithReciter = useCallback(
    (ayah: AyahItem, surah: SurahSummary, reciter: Reciter) => {
      if (!reciter.supportsAyahAudio) {
        setPlayingSurah(surah);
        setAudioMode('surah');
        setActiveAyahNumber(null);
        setAudioLoading(true);
        setPlayerVisible(true);
        const surahKey = buildSurahAudioKey(reciter.id, surah.number);
        getOfflineAudioBlob(surahKey)
          .then((blob) => {
            if (blob) return startAudioSrc('', surahKey);
            return resolveSurahAudioUrl(reciter, surah.number).then((url) =>
              startAudioSrc(url, surahKey)
            );
          })
          .catch(() => {
            setAudioLoading(false);
            setAudioError('Could not resolve Surah audio URL.');
          });
        return;
      }
      setPlayingSurah(surah);
      setActiveAyahNumber(ayah.numberInSurah);
      setAudioMode('ayah');
      const ayahKey = buildAyahAudioKey(reciter.id, ayah.number);
      void startAudioSrc(getAyahAudioUrl(reciter, ayah.number), ayahKey);
    },
    [startAudioSrc]
  );

  const playFullSurahWithReciter = useCallback(
    async (surah: SurahSummary, reciter: Reciter) => {
      setPlayingSurah(surah);
      setAudioMode('surah');
      setActiveAyahNumber(null);
      setAudioLoading(true);
      setPlayerVisible(true);
      const surahKey = buildSurahAudioKey(reciter.id, surah.number);
      try {
        const cachedBlob = await getOfflineAudioBlob(surahKey);
        if (cachedBlob) {
          await startAudioSrc('', surahKey);
          return;
        }
        const url = await resolveSurahAudioUrl(reciter, surah.number);
        await startAudioSrc(url, surahKey);
      } catch {
        setAudioLoading(false);
        setAudioError('Could not resolve Surah audio URL.');
      }
    },
    [startAudioSrc]
  );

  const handleTogglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.src) {
      const target = selectedSurah ?? surahs[0];
      if (!target) return;
      if (audioMode === 'ayah' && ayahs.length > 0) {
        playAyahWithReciter(ayahs[0], target, activeReciter);
      } else {
        playFullSurahWithReciter(target, activeReciter);
      }
      return;
    }
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [
    isPlaying,
    selectedSurah,
    surahs,
    audioMode,
    ayahs,
    activeReciter,
    playAyahWithReciter,
    playFullSurahWithReciter,
  ]);

  const handleNext = useCallback(() => {
    const targetSurah = playingSurah ?? selectedSurah;
    if (!targetSurah) return;
    if (audioMode === 'ayah' && ayahs.length > 0 && activeAyahNumber !== null) {
      const nextIdx = ayahs.findIndex((a) => a.numberInSurah === activeAyahNumber) + 1;
      if (nextIdx < ayahs.length) {
        playAyahWithReciter(ayahs[nextIdx], targetSurah, activeReciter);
        return;
      }
    }
    const nextSurah = surahs.find((s) => s.number === targetSurah.number + 1);
    if (nextSurah) {
      setSelectedSurah(nextSurah);
      playFullSurahWithReciter(nextSurah, activeReciter);
    }
  }, [
    playingSurah,
    selectedSurah,
    audioMode,
    ayahs,
    activeAyahNumber,
    surahs,
    activeReciter,
    playAyahWithReciter,
    playFullSurahWithReciter,
  ]);

  const handlePrev = useCallback(() => {
    const targetSurah = playingSurah ?? selectedSurah;
    if (!targetSurah) return;
    if (audioMode === 'ayah' && ayahs.length > 0 && activeAyahNumber !== null) {
      const prevIdx = ayahs.findIndex((a) => a.numberInSurah === activeAyahNumber) - 1;
      if (prevIdx >= 0) {
        playAyahWithReciter(ayahs[prevIdx], targetSurah, activeReciter);
        return;
      }
    }
    const prevSurah = surahs.find((s) => s.number === targetSurah.number - 1);
    if (prevSurah) {
      setSelectedSurah(prevSurah);
      playFullSurahWithReciter(prevSurah, activeReciter);
    }
  }, [
    playingSurah,
    selectedSurah,
    audioMode,
    ayahs,
    activeAyahNumber,
    surahs,
    activeReciter,
    playAyahWithReciter,
    playFullSurahWithReciter,
  ]);

  const handleSwitchSlot = useCallback(
    (slot: 'primary' | 'secondary') => {
      setActiveSlot(slot);
      const nextReciter = slot === 'primary' ? primaryReciter : secondaryReciter;
      const targetSurah = playingSurah ?? selectedSurah;
      if (!targetSurah) return;
      if (audioMode === 'ayah' && activeAyahNumber !== null) {
        const ayah = ayahs.find((a) => a.numberInSurah === activeAyahNumber);
        if (ayah) {
          playAyahWithReciter(ayah, targetSurah, nextReciter);
          return;
        }
      }
      playFullSurahWithReciter(targetSurah, nextReciter);
    },
    [
      primaryReciter,
      secondaryReciter,
      playingSurah,
      selectedSurah,
      audioMode,
      activeAyahNumber,
      ayahs,
      playAyahWithReciter,
      playFullSurahWithReciter,
    ]
  );

  const handleToggleBookmark = (surah: SurahSummary, ayah: AyahItem) => {
    const id = `${surah.number}:${ayah.numberInSurah}`;
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === id)) {
        return prev.filter((b) => b.id !== id);
      }
      return [
        {
          id,
          surahNumber: surah.number,
          surahName: surah.englishName,
          ayahNumber: ayah.numberInSurah,
          arabicSnippet: ayah.arabic,
          translationSnippet: uiLang === 'bn' ? ayah.bangla : ayah.english,
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Background Play: Media Session API for lock-screen & notification controls on Android/iOS/Desktop
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const targetSurah = playingSurah ?? selectedSurah;
    if (!targetSurah) return;

    const title =
      audioMode === 'ayah' && activeAyahNumber != null
        ? `${targetSurah.number}. ${targetSurah.englishName} (${targetSurah.number}:${activeAyahNumber})`
        : `${targetSurah.number}. ${targetSurah.englishName}`;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: activeReciter.name,
        album: uiLang === 'bn' ? 'নূরুল কুরআন' : 'Noorul Quran',
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch {
      // Ignore browsers that reject MediaMetadata
    }

    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {
      // ignore
    }

    const safeSet = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // unsupported action
      }
    };

    safeSet('play', () => {
      const el = audioRef.current;
      if (el && el.src) {
        el.play().then(() => setIsPlaying(true)).catch(() => {});
      } else {
        handleTogglePlay();
      }
    });
    safeSet('pause', () => {
      audioRef.current?.pause();
      setIsPlaying(false);
    });
    safeSet('previoustrack', () => handlePrev());
    safeSet('nexttrack', () => handleNext());
    safeSet('seekto', (details) => {
      const el = audioRef.current;
      if (el && typeof details.seekTime === 'number') {
        el.currentTime = details.seekTime;
        setCurrentTime(details.seekTime);
      }
    });
    safeSet('seekbackward', (details) => {
      const el = audioRef.current;
      if (el) {
        const next = Math.max(0, el.currentTime - (details.seekOffset ?? 10));
        el.currentTime = next;
        setCurrentTime(next);
      }
    });
    safeSet('seekforward', (details) => {
      const el = audioRef.current;
      if (el) {
        const cap = Number.isFinite(el.duration) ? el.duration : el.currentTime + 10;
        const next = Math.min(cap, el.currentTime + (details.seekOffset ?? 10));
        el.currentTime = next;
        setCurrentTime(next);
      }
    });
  }, [
    playingSurah,
    selectedSurah,
    activeReciter.name,
    activeAyahNumber,
    audioMode,
    isPlaying,
    uiLang,
    handleTogglePlay,
    handlePrev,
    handleNext,
  ]);

  // Download current Surah audio (either ayah-by-ayah if supported or full surah MP3) into IndexedDB
  const selectedSurahOfflineMeta = selectedSurah
    ? offlineItems.find(
        (m) => m.surahNumber === selectedSurah.number && m.reciterId === activeReciter.id
      )
    : undefined;

  const handleDownloadSurahOffline = useCallback(async () => {
    if (!selectedSurah || offlineDownloading) return;
    setOfflineDownloading(true);
    setAudioError(null);

    try {
      const shouldSaveAyahs =
        audioMode === 'ayah' && activeReciter.supportsAyahAudio && ayahs.length > 0;

      if (shouldSaveAyahs) {
        setOfflineProgress({ done: 0, total: ayahs.length });
        let totalBytes = 0;
        for (let i = 0; i < ayahs.length; i++) {
          const ayah = ayahs[i];
          const url = getAyahAudioUrl(activeReciter, ayah.number);
          const blob = await fetchAudioViaProxy(url);
          await saveOfflineAudioBlob(buildAyahAudioKey(activeReciter.id, ayah.number), blob);
          totalBytes += blob.size;
          setOfflineProgress({ done: i + 1, total: ayahs.length });
        }
        await saveOfflineSurahMeta({
          key: buildSurahMetaKey(activeReciter.id, selectedSurah.number, 'ayah'),
          reciterId: activeReciter.id,
          reciterName: activeReciter.name,
          surahNumber: selectedSurah.number,
          surahName: selectedSurah.englishName,
          mode: 'ayah',
          totalSizeBytes: totalBytes,
          itemCount: ayahs.length,
          savedAt: new Date().toISOString(),
        });
      } else {
        setOfflineProgress({ done: 0, total: 1 });
        const url = await resolveSurahAudioUrl(activeReciter, selectedSurah.number);
        const blob = await fetchAudioViaProxy(url);
        await saveOfflineAudioBlob(buildSurahAudioKey(activeReciter.id, selectedSurah.number), blob);
        setOfflineProgress({ done: 1, total: 1 });
        await saveOfflineSurahMeta({
          key: buildSurahMetaKey(activeReciter.id, selectedSurah.number, 'surah'),
          reciterId: activeReciter.id,
          reciterName: activeReciter.name,
          surahNumber: selectedSurah.number,
          surahName: selectedSurah.englishName,
          mode: 'surah',
          totalSizeBytes: blob.size,
          itemCount: 1,
          savedAt: new Date().toISOString(),
        });
      }

      await refreshOfflineItems();
    } catch {
      setAudioError(
        uiLang === 'bn'
          ? 'অফলাইন অডিও ডাউনলোড সম্পন্ন হয়নি — ইন্টারনেট পরীক্ষা করুন।'
          : 'Offline audio download failed — please check your connection.'
      );
    } finally {
      setOfflineDownloading(false);
      setOfflineProgress(null);
    }
  }, [
    selectedSurah,
    offlineDownloading,
    audioMode,
    activeReciter,
    ayahs,
    refreshOfflineItems,
    uiLang,
  ]);

  const handleDeleteOfflineMeta = useCallback(
    async (meta: OfflineSurahMeta) => {
      let globalNums: number[] | undefined;
      if (meta.mode === 'ayah') {
        if (selectedSurah?.number === meta.surahNumber && ayahs.length > 0) {
          globalNums = ayahs.map((a) => a.number);
        } else {
          try {
            const loaded = await fetchSurahAyahs(meta.surahNumber);
            globalNums = loaded.map((a) => a.number);
          } catch {
            globalNums = [];
          }
        }
      }
      await deleteOfflineSurah(meta.reciterId, meta.surahNumber, meta.mode, globalNums);
      await refreshOfflineItems();
    },
    [selectedSurah?.number, ayahs, refreshOfflineItems]
  );

  const handlePlayOfflineMeta = useCallback(
    (meta: OfflineSurahMeta) => {
      const targetSurah = surahs.find((s) => s.number === meta.surahNumber);
      const targetReciter = RECITERS.find((r) => r.id === meta.reciterId) ?? activeReciter;
      if (!targetSurah) return;
      setSelectedSurah(targetSurah);
      setPrimaryReciter(targetReciter);
      setActiveSlot('primary');
      setTab('quran');
      setQuranViewMode('reader');

      if (meta.mode === 'surah') {
        void playFullSurahWithReciter(targetSurah, targetReciter);
      } else {
        setAudioMode('ayah');
        fetchSurahAyahs(targetSurah.number)
          .then((list) => {
            if (list[0]) playAyahWithReciter(list[0], targetSurah, targetReciter);
          })
          .catch(() => {});
      }
    },
    [surahs, activeReciter, playFullSurahWithReciter, playAyahWithReciter]
  );

  const navItems: Array<{ id: AppTab; labelBn: string; labelEn: string; icon: React.ReactNode }> = [
    { id: 'quran', labelBn: 'কুরআন', labelEn: 'Quran', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'reciters', labelBn: 'কারীগণ', labelEn: 'Reciters', icon: <Headphones className="w-4 h-4" /> },
    { id: 'hadith', labelBn: 'হাদীস', labelEn: 'Hadith', icon: <ScrollText className="w-4 h-4" /> },
    { id: 'library', labelBn: 'লাইব্রেরি', labelEn: 'Library', icon: <Library className="w-4 h-4" /> },
    { id: 'lifestyle', labelBn: 'ইসলামিক লাইফস্টাইল', labelEn: 'Islamic Lifestyle', icon: <MoonStar className="w-4 h-4" /> },
    {
      id: 'bookmarks',
      labelBn: `বুকমার্ক (${bookmarks.length})`,
      labelEn: `Saved (${bookmarks.length})`,
      icon: <Bookmark className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className={`min-h-screen transition-colors ${
        dark ? 'bg-[#080f0d] text-[#f5f2ea]' : 'bg-[#f8f6f0] text-[#052e24]'
      } ${playerVisible ? 'pb-52 md:pb-28' : 'pb-20 md:pb-10'}`}
    >
      <OfflineIndicator uiLang={uiLang} />

      {/* Hidden global audio element */}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setCurrentTime(el.currentTime);
          if (
            typeof navigator !== 'undefined' &&
            'mediaSession' in navigator &&
            Number.isFinite(el.duration) &&
            el.duration > 0
          ) {
            try {
              navigator.mediaSession.setPositionState({
                duration: el.duration,
                playbackRate: el.playbackRate,
                position: Math.min(el.currentTime, el.duration),
              });
            } catch {
              // ignore
            }
          }
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          if (repeatOne) {
            const el = audioRef.current;
            if (el) {
              el.currentTime = 0;
              el.play().catch(() => {});
            }
          } else {
            handleNext();
          }
        }}
        onError={() => {
          setIsPlaying(false);
          setAudioLoading(false);
          setAudioError(
            uiLang === 'bn'
              ? 'অডিও ফাইল পাওয়া যায়নি — অন্য কারী বা মোড চেষ্টা করুন।'
              : 'Audio stream unavailable — try another reciter or mode.'
          );
        }}
      />

      {/* Slide-Over Adaptive Drawer (Mobile & Tablet) */}
      <AppDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        tab={tab}
        onSelectTab={(nextTab) => {
          setTab(nextTab);
          if (nextTab === 'quran') {
            setQuranViewMode('directory');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        uiLang={uiLang}
        onChangeLang={setUiLang}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        playerVisible={playerVisible}
        onTogglePlayer={() => setPlayerVisible((v) => !v)}
        arabicSize={arabicSize}
        onChangeArabicSize={(size) => {
          setArabicSize(size);
          setReadingPrefs((prev) => ({ ...prev, arabicSize: size }));
        }}
        bookmarksCount={bookmarks.length}
        offlineAudioCount={offlineItems.length}
        onOpenOfflineManager={() => setOfflineManagerOpen(true)}
        onOpenInfoPage={(id) => setActiveInfoPage(id)}
      />

      {/* Sticky Top Header: Deep Emerald Editorial Navigation */}
      <header
        className={`sticky top-0 z-30 bg-[#052e24]/95 backdrop-blur-md text-[#f5f2ea] border-b border-[#d6b36a]/25 shadow-sm ${
          tab === 'quran' && quranViewMode === 'directory' ? 'hidden lg:block' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {/* Hamburger button for Mobile & Tablet */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5 text-[#f0d99a]" />
            </button>

            <button
              type="button"
              onClick={() => setTab('quran')}
              className="flex items-center gap-2.5 sm:gap-3 min-w-0 cursor-pointer"
            >
              <img
                src="/icons/mipmap-xxxhdpi/ic_launcher.png"
                alt="Noorul Quran"
                className="w-9 h-9 md:w-10 md:h-10 rounded-xl shadow border border-[#d6b36a]/40 shrink-0"
              />
              <div className="text-left min-w-0">
                <p className="font-bold text-sm sm:text-base lg:text-lg leading-tight text-[#f0d99a] truncate">
                  {uiLang === 'bn' ? 'নূরুল কুরআন' : 'Noorul Quran'}
                </p>
                <p className="text-[10px] sm:text-[11px] text-[#a8b3aa] truncate hidden lg:block">
                  {uiLang === 'bn'
                    ? 'কুরআন · হাদীস · লাইব্রেরি · ৭১ কারী'
                    : 'Quran · Hadith · Library · 71 Reciters'}
                </p>
              </div>
            </button>
          </div>

          {/* Tablet & Desktop Horizontal Navigation */}
          <nav className="hidden md:flex items-center gap-1 relative">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 lg:py-2 rounded-xl text-[11px] lg:text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#d6b36a] text-[#052e24] shadow'
                    : 'text-[#f5f2ea]/85 hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{uiLang === 'bn' ? item.labelBn : item.labelEn}</span>
              </button>
            ))}

            {/* Help & Information Mega-Dropdown */}
            <div className="relative group">
              <button
                type="button"
                className="inline-flex items-center gap-1 px-2.5 lg:px-3 py-1.5 lg:py-2 rounded-xl text-[11px] lg:text-xs font-semibold text-[#f5f2ea]/85 hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-4 h-4 text-[#f0d99a]" />
                <span>{uiLang === 'bn' ? 'সহায়তা ও তথ্য' : 'Help & Info'}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              <div className="absolute right-0 top-full pt-2 w-[470px] max-w-[92vw] hidden group-hover:block group-focus-within:block z-50">
                <div
                  className={`rounded-2xl border shadow-2xl p-4 font-bengali ${
                    dark
                      ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                      : 'bg-[#ffffff] border-[#052e24]/15 text-[#052e24]'
                  }`}
                >
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-3">
                      {INFO_GROUPS.filter((g) => g.id !== 'legal').map((group) => (
                        <div key={group.id} className="space-y-1">
                          <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777f79] dark:text-[#a8b3aa]">
                            {uiLang === 'bn' ? group.labelBn : group.labelEn}
                          </p>
                          <div className="space-y-0.5">
                            {INFO_PAGES.filter((p) => p.group === group.id).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setActiveInfoPage(item.id)}
                                className={`w-full text-left px-2.5 py-2 rounded-xl transition cursor-pointer ${
                                  dark ? 'hover:bg-white/8' : 'hover:bg-[#f8f6f0]'
                                }`}
                              >
                                <p className="text-xs font-bold leading-snug">
                                  {uiLang === 'bn' ? item.labelBn : item.labelEn}
                                </p>
                                <p className="text-[11px] text-[#777f79] dark:text-[#a8b3aa] leading-snug line-clamp-1">
                                  {uiLang === 'bn' ? item.descBn : item.descEn}
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1 border-l border-current/10 pl-3">
                      {INFO_GROUPS.filter((g) => g.id === 'legal').map((group) => (
                        <div key={group.id} className="space-y-1">
                          <p className="px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777f79] dark:text-[#a8b3aa]">
                            {uiLang === 'bn' ? group.labelBn : group.labelEn}
                          </p>
                          <div className="space-y-0.5">
                            {INFO_PAGES.filter((p) => p.group === group.id).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setActiveInfoPage(item.id)}
                                className={`w-full text-left px-2.5 py-2 rounded-xl transition cursor-pointer ${
                                  dark ? 'hover:bg-white/8' : 'hover:bg-[#f8f6f0]'
                                }`}
                              >
                                <p className="text-xs font-bold leading-snug">
                                  {uiLang === 'bn' ? item.labelBn : item.labelEn}
                                </p>
                                <p className="text-[11px] text-[#777f79] dark:text-[#a8b3aa] leading-snug line-clamp-1">
                                  {uiLang === 'bn' ? item.descBn : item.descEn}
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </nav>

          {/* Utility toggles */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton uiLang={uiLang} variant="header" />

            <button
              type="button"
              onClick={() => setUiLang((l) => (l === 'bn' ? 'en' : 'bn'))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-[#d6b36a]/30 text-[11px] sm:text-xs font-semibold cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-[#d6b36a]" />
              <span>{uiLang === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label="Toggle theme"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer"
            >
              {dark ? <Sun className="w-4 h-4 text-[#f0d99a]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Premium Islamic Editorial Hero */}
      {tab === 'quran' && quranViewMode === 'reader' && (
        <section className="relative overflow-hidden bg-[#052e24] text-[#f5f2ea] border-b border-[#d6b36a]/25">
          <img
            src="/assets/quran-hero.jpg"
            alt="Holy Quran"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#052e24]/95 via-[#052e24]/88 to-[#0b4635]/65" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
            <div className="max-w-2xl space-y-3.5">
              <p className="font-arabic text-2xl sm:text-3xl text-[#f0d99a] leading-relaxed">
                نُورُ الْقُرْآنِ الْكَرِيمِ
              </p>
              <h1 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight leading-[1.2] text-[#f5f2ea] font-bengali [text-wrap:balance]">
                {uiLang === 'bn'
                  ? 'কুরআনের আলোয় আলোকিত হোক প্রতিটি জীবন'
                  : 'Illuminate Every Life with the Light of the Quran'}
              </h1>
              <p className="text-sm sm:text-base text-[#f5f2ea]/80 font-bengali max-w-xl leading-relaxed">
                {uiLang === 'bn'
                  ? 'পবিত্র আল-কুরআন পড়ুন, শুনুন এবং বুঝুন—সহজ ও সুন্দর একটি ডিজিটাল অভিজ্ঞতায়।'
                  : 'Read, listen, and reflect upon the Holy Quran with clarity, authentic translations, and calm editorial comfort.'}
              </p>

              {/* Hero Actions */}
              <div className="flex items-center gap-2.5 sm:gap-3 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('noorul-main-content')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:py-3 rounded-xl bg-[#d6b36a] hover:bg-[#f0d99a] text-[#052e24] font-bold text-sm transition cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>{uiLang === 'bn' ? 'কুরআন পড়ুন' : 'Read Quran'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedSurah) playFullSurahWithReciter(selectedSurah, activeReciter);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-[#d6b36a]/40 text-sm font-semibold transition cursor-pointer text-[#f5f2ea] whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current text-[#f0d99a]" />
                  <span>{uiLang === 'bn' ? 'তিলাওয়াত শুনুন' : 'Listen to Recitation'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuranViewMode('directory');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-3 rounded-xl text-sm font-medium text-[#f0d99a] hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
                >
                  <span>{uiLang === 'bn' ? '১১৪ সূরা তালিকা' : '114 Surahs'}</span>
                </button>
              </div>
            </div>

            {/* Hero Quran Search Box */}
            <div className="w-full lg:w-[360px] shrink-0 relative">
              <div className="relative">
                <Search className="w-4 h-4 text-[#f0d99a] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder={
                    uiLang === 'bn'
                      ? 'সূরা খুঁজুন (যেমন: Fatiha, Yaseen, 36)...'
                      : 'Search surah name or number...'
                  }
                  aria-label={uiLang === 'bn' ? 'সূরা অনুসন্ধান' : 'Search surah'}
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-[#080f0d]/75 border border-[#d6b36a]/35 text-sm text-[#f5f2ea] placeholder:text-[#a8b3aa] focus:outline-none focus:border-[#f0d99a] font-bengali"
                />
              </div>
              {heroSearch.trim() && (
                <div className="absolute inset-x-0 top-full mt-2 rounded-xl border border-[#d6b36a]/35 bg-[#101b17] text-[#f5f2ea] shadow-xl overflow-hidden z-40 max-h-64 overflow-y-auto">
                  {surahs
                    .filter((s) => {
                      const q = heroSearch.trim().toLowerCase();
                      return (
                        String(s.number) === q ||
                        s.englishName.toLowerCase().includes(q) ||
                        s.englishNameTranslation.toLowerCase().includes(q) ||
                        s.name.includes(q)
                      );
                    })
                    .slice(0, 6)
                    .map((s) => (
                      <button
                        key={s.number}
                        type="button"
                        onClick={() => {
                          setSelectedSurah(s);
                          setHeroSearch('');
                          setQuranViewMode('reader');
                          document.getElementById('noorul-main-content')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#17251f] transition cursor-pointer border-b border-white/5 last:border-0"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#f5f2ea] truncate">
                            {s.number}. {s.englishName}
                          </p>
                          <p className="text-[11px] text-[#a8b3aa] truncate">
                            {s.englishNameTranslation} · {s.numberOfAyahs} {uiLang === 'bn' ? 'আয়াত' : 'Ayahs'}
                          </p>
                        </div>
                        <span className="font-arabic text-lg text-[#f0d99a] shrink-0">
                          {s.name.replace('سُورَةُ ', '')}
                        </span>
                      </button>
                    ))}
                  {surahs.filter((s) => {
                    const q = heroSearch.trim().toLowerCase();
                    return (
                      String(s.number) === q ||
                      s.englishName.toLowerCase().includes(q) ||
                      s.englishNameTranslation.toLowerCase().includes(q) ||
                      s.name.includes(q)
                    );
                  }).length === 0 && (
                    <p className="px-4 py-3 text-xs text-[#a8b3aa] font-bengali">
                      {uiLang === 'bn' ? 'কোনো সূরা পাওয়া যায়নি।' : 'No matching surah found.'}
                    </p>
                  )}
                </div>
              )}
              {selectedSurah && (
                <p className="mt-2.5 text-xs text-[#a8b3aa] font-bengali flex items-center gap-1.5 px-1">
                  <span>{uiLang === 'bn' ? 'বর্তমান সূরা:' : 'Current Surah:'}</span>
                  <span className="text-[#f0d99a] font-semibold">
                    {selectedSurah.number}. {selectedSurah.englishName}
                  </span>
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <main
        id="noorul-main-content"
        className={`max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 ${
          tab === 'quran' && quranViewMode === 'directory' ? 'pt-3 lg:pt-6 pb-6' : 'py-5 sm:py-6'
        }`}
      >
        {tab === 'quran' && quranViewMode === 'directory' && (
          <SurahDirectoryView
            uiLang={uiLang}
            dark={dark}
            surahs={surahs}
            lastReadSurah={selectedSurah}
            onOpenSurah={(surah) => {
              setSelectedSurah(surah);
              setQuranViewMode('reader');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        )}

        {tab === 'quran' && quranViewMode === 'reader' && (
          <QuranReader
            uiLang={uiLang}
            dark={dark}
            surahs={surahs}
            selectedSurah={selectedSurah}
            onSelectSurah={setSelectedSurah}
            ayahs={ayahs}
            loading={loadingSurah}
            error={surahError}
            activeAyahNumber={
              playingSurah?.number === selectedSurah?.number ? activeAyahNumber : null
            }
            isPlaying={isPlaying}
            onPlayAyah={(ayah) => {
              if (!selectedSurah) return;
              if (
                playingSurah?.number === selectedSurah.number &&
                activeAyahNumber === ayah.numberInSurah &&
                audioMode === 'ayah'
              ) {
                handleTogglePlay();
              } else {
                playAyahWithReciter(ayah, selectedSurah, activeReciter);
              }
            }}
            onPlayFullSurah={() => {
              if (selectedSurah) playFullSurahWithReciter(selectedSurah, activeReciter);
            }}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            arabicSize={arabicSize}
            onChangeArabicSize={(size) => {
              setArabicSize(size);
              setReadingPrefs((prev) => ({ ...prev, arabicSize: size }));
            }}
            readingPrefs={readingPrefs}
            onChangeReadingPrefs={setReadingPrefs}
            isSurahOfflineSaved={Boolean(selectedSurahOfflineMeta)}
            offlineDownloading={offlineDownloading}
            offlineProgress={offlineProgress}
            onDownloadSurahOffline={() => void handleDownloadSurahOffline()}
            onRemoveSurahOffline={() => {
              if (selectedSurahOfflineMeta) {
                void handleDeleteOfflineMeta(selectedSurahOfflineMeta);
              }
            }}
            onBackToDirectory={() => {
              setQuranViewMode('directory');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {tab === 'reciters' && (
          <RecitersView
            uiLang={uiLang}
            dark={dark}
            primaryReciter={primaryReciter}
            secondaryReciter={secondaryReciter}
            onSelectPrimary={(r) => {
              setPrimaryReciter(r);
              setActiveSlot('primary');
            }}
            onSelectSecondary={(r) => {
              setSecondaryReciter(r);
              setActiveSlot('secondary');
            }}
            onAuditionReciter={(r) => {
              const target = selectedSurah ?? surahs[0];
              if (target) playFullSurahWithReciter(target, r);
            }}
            selectedSurah={selectedSurah}
          />
        )}

        {tab === 'hadith' && <HadithView uiLang={uiLang} dark={dark} />}

        {tab === 'library' && <LibraryView uiLang={uiLang} dark={dark} />}

        {tab === 'lifestyle' && <IslamicLifestyleView uiLang={uiLang} dark={dark} />}

        {tab === 'bookmarks' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-[#d6b36a]" />
              {uiLang === 'bn' ? 'সংরক্ষিত আয়াতসমূহ' : 'Saved Bookmarks'}
            </h2>
            {bookmarks.length === 0 ? (
              <div
                className={`rounded-2xl border p-12 text-center opacity-70 ${
                  dark ? 'bg-[#080f0d] border-[#d6b36a]/20' : 'bg-[#ffffff] border-black/8'
                }`}
              >
                {uiLang === 'bn'
                  ? 'এখনও কোনো আয়াত বুকমার্ক করা হয়নি।'
                  : 'No bookmarked verses yet. Click the bookmark icon on any ayah to save it here.'}
              </div>
            ) : (
              bookmarks.map((b) => (
                <article
                  key={b.id}
                  className={`rounded-2xl border p-5 space-y-3 ${
                    dark ? 'bg-[#080f0d] border-[#d6b36a]/20' : 'bg-[#ffffff] border-black/8'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        const s = surahs.find((x) => x.number === b.surahNumber);
                        if (s) {
                          setSelectedSurah(s);
                          setQuranViewMode('reader');
                          setTab('quran');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#101b17] text-[#f0d99a] border border-[#d6b36a]/30 text-xs font-bold hover:bg-[#080f0d] cursor-pointer"
                    >
                      {b.surahName} ({b.surahNumber}:{b.ayahNumber})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBookmarks((prev) => prev.filter((item) => item.id !== b.id))
                      }
                      aria-label="Remove bookmark"
                      className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p dir="rtl" className="font-arabic text-2xl text-right">
                    {b.arabicSnippet}
                  </p>
                  <p className="font-bengali text-sm opacity-85">{b.translationSnippet}</p>
                </article>
              ))
            )}
          </div>
        )}
      </main>

      {/* Persistent Bottom Dual-Reciter Audio Player */}
      {playerVisible && (
        <AudioPlayerBar
          uiLang={uiLang}
          dark={dark}
          surah={playingSurah ?? selectedSurah}
          activeAyahNumber={activeAyahNumber}
          totalAyahs={ayahs.length || playingSurah?.numberOfAyahs || 0}
          audioMode={audioMode}
          onChangeAudioMode={(mode) => {
            setAudioMode(mode);
            const target = playingSurah ?? selectedSurah;
            if (!target) return;
            if (mode === 'surah') {
              playFullSurahWithReciter(target, activeReciter);
            } else if (ayahs.length > 0) {
              playAyahWithReciter(ayahs[0], target, activeReciter);
            }
          }}
          primaryReciter={primaryReciter}
          secondaryReciter={secondaryReciter}
          activeSlot={activeSlot}
          onSwitchSlot={handleSwitchSlot}
          isPlaying={isPlaying}
          isLoading={audioLoading}
          errorMsg={audioError}
          currentTime={currentTime}
          duration={duration}
          playbackRate={playbackRate}
          repeatOne={repeatOne}
          onTogglePlay={handleTogglePlay}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={(t) => {
            if (audioRef.current) {
              audioRef.current.currentTime = t;
              setCurrentTime(t);
            }
          }}
          onChangeRate={setPlaybackRate}
          onToggleRepeat={() => setRepeatOne((v) => !v)}
          onClose={() => setPlayerVisible(false)}
          playingFromOffline={playingFromOffline}
          offlineCount={offlineItems.length}
          onOpenOfflineManager={() => setOfflineManagerOpen(true)}
        />
      )}

      <OfflineAudioManagerModal
        open={offlineManagerOpen}
        onClose={() => setOfflineManagerOpen(false)}
        uiLang={uiLang}
        dark={dark}
        items={offlineItems}
        onPlayOffline={handlePlayOfflineMeta}
        onDeleteOffline={(item) => void handleDeleteOfflineMeta(item)}
      />

      {/* Native Android-style Fixed Bottom Navigation Bar (Mobile < 768px only) */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t h-16 pb-[env(safe-area-inset-bottom)] flex items-center justify-around px-1 backdrop-blur-md ${
          dark
            ? 'bg-[#080f0d]/98 border-[#d6b36a]/20 text-[#a8b3aa]'
            : 'bg-[#052e24]/98 border-[#d6b36a]/25 text-[#a8b3aa]'
        } shadow-[0_-4px_20px_rgba(0,0,0,0.35)]`}
      >
        {(
          [
            { id: 'quran', bn: 'কুরআন', en: 'Quran', icon: <BookOpen className="w-5 h-5" /> },
            { id: 'reciters', bn: 'কারীগণ', en: 'Reciters', icon: <Headphones className="w-5 h-5" /> },
            { id: 'hadith', bn: 'হাদীস', en: 'Hadith', icon: <ScrollText className="w-5 h-5" /> },
            { id: 'library', bn: 'লাইব্রেরি', en: 'Library', icon: <Library className="w-4.5 h-4.5" /> },
            { id: 'lifestyle', bn: 'লাইফস্টাইল', en: 'Lifestyle', icon: <MoonStar className="w-4.5 h-4.5" /> },
            {
              id: 'bookmarks',
              bn: 'বুকমার্ক',
              en: 'Saved',
              icon: <Bookmark className="w-4.5 h-4.5" />,
            },
          ] as Array<{ id: AppTab; bn: string; en: string; icon: React.ReactNode }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition cursor-pointer min-w-0 ${
                active ? 'text-[#f0d99a]' : 'text-[#a8b3aa]'
              }`}
            >
              <span
                className={`px-2 py-0.5 rounded-full transition ${
                  active ? 'bg-[#d6b36a]/20 text-[#f0d99a]' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[9.5px] font-semibold font-bengali leading-none truncate max-w-full">
                {uiLang === 'bn' ? item.bn : item.en}
              </span>
            </button>
          );
        })}
      </nav>

      <InfoModal
        pageId={activeInfoPage}
        uiLang={uiLang}
        dark={dark}
        onSelectPage={(id) => setActiveInfoPage(id)}
        onClose={() => setActiveInfoPage(null)}
      />

      <PrayerAlertMonitor uiLang={uiLang} />

      <Footer
        uiLang={uiLang}
        onSelectTab={setTab}
        onOpenInfoPage={(id) => setActiveInfoPage(id)}
      />
    </div>
  );
}
