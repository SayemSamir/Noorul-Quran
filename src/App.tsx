import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  HardDrive,
  Headphones,
  HelpCircle,
  ChevronDown,
  Languages,
  Library,
  Menu,
  Moon,
  MoonStar,
  ScrollText,
  Sun,
  Trash2,
} from 'lucide-react';
import { AppDrawer } from './components/AppDrawer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { HadithView, prefetchHadithData } from './components/HadithView';
import { IslamicCalligraphyHero } from './components/IslamicCalligraphyHero';
import { IslamicLifestyleView } from './features/islamic-lifestyle/IslamicLifestyleView';
import { PrayerAlertMonitor } from './features/islamic-lifestyle/shared/PrayerAlertMonitor';
import { Footer } from './components/Footer';
import { INFO_GROUPS, INFO_PAGES } from './lib/infoCenterData';
import { InfoModal } from './components/InfoModal';
import { LibraryView } from './components/LibraryView';
import { OfflineCenterModal, type OfflineCenterTab } from './components/OfflineCenterModal';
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
  fetchChapterAudioWithTimings,
  fetchSurahAyahs,
  fetchSurahList,
  getAyahAudioUrl,
  getSurahFallbackAudioUrls,
  resolveSurahAudioUrl,
  setCachedSurahDuration,
} from './lib/quranApi';
import {
  addItemToCustomPlaylist,
  clearListeningHistory,
  createCustomPlaylist,
  deleteCustomPlaylist,
  loadAudioVolume,
  loadCustomPlaylists,
  loadFavoriteReciterIds,
  loadFavoriteSurahNumbers,
  loadListeningHistory,
  loadPlaybackCheckpoint,
  recordListeningHistory,
  removeItemFromCustomPlaylist,
  reorderCustomPlaylistItems,
  saveAudioVolume,
  savePlaybackCheckpoint,
  toggleFavoriteReciterId,
  toggleFavoriteSurahNumber,
} from './lib/audioLibrary';
import { getAvailableSurahNumbers, isSurahAvailableForReciter } from './lib/reciterProfiles';
import { loadReadingPrefs, saveReadingPrefs, type ReadingPrefs } from './lib/readingPrefs';
import {
  initBackNavigation,
  registerBackHandler,
  setDefaultBackFallback,
} from './lib/backNavigation';
import type {
  AppTab,
  AudioQueueItem,
  AudioRepeatMode,
  AyahItem,
  AyahRepeatRange,
  Bookmark as BookmarkType,
  CustomAudioPlaylist,
  ListeningHistoryEntry,
  PlaybackCheckpoint,
  ReadingTheme,
  Reciter,
  SurahSummary,
  UiLang,
  VerseTimingSegment,
} from './types';

const STORAGE_BOOKMARKS = 'noorul_quran_bookmarks_v1';
const STORAGE_PREFS = 'noorul_quran_prefs_v1';

const STORAGE_TAB = 'noorul_quran_active_tab_v1';

export default function App() {
  const [tab, setTab] = useState<AppTab>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TAB) as AppTab | null;
      if (saved && ['quran', 'reciters', 'hadith', 'library', 'lifestyle', 'bookmarks'].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'quran';
  });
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
  const [repeatMode, setRepeatMode] = useState<AudioRepeatMode>('none');
  const repeatOne = repeatMode === 'ayah' || repeatMode === 'surah';
  const [volume, setVolume] = useState<number>(() => loadAudioVolume().volume);
  const [isMuted, setIsMuted] = useState<boolean>(() => loadAudioVolume().muted);
  const [queue, setQueue] = useState<AudioQueueItem[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(-1);
  const [sleepTimerEndsAt, setSleepTimerEndsAt] = useState<number | null>(null);
  const [ayahRepeatRange, setAyahRepeatRange] = useState<AyahRepeatRange | null>(null);
  const [chapterTimestamps, setChapterTimestamps] = useState<VerseTimingSegment[]>([]);
  const [favoriteReciterIds, setFavoriteReciterIds] = useState<string[]>(() =>
    loadFavoriteReciterIds()
  );
  const [favoriteSurahNumbers, setFavoriteSurahNumbers] = useState<number[]>(() =>
    loadFavoriteSurahNumbers()
  );
  const [listeningHistory, setListeningHistory] = useState<ListeningHistoryEntry[]>(() =>
    loadListeningHistory()
  );
  const [customPlaylists, setCustomPlaylists] = useState<CustomAudioPlaylist[]>(() =>
    loadCustomPlaylists()
  );
  const [checkpoint, setCheckpoint] = useState<PlaybackCheckpoint | null>(() =>
    loadPlaybackCheckpoint()
  );

  const [readingPrefs, setReadingPrefs] = useState<ReadingPrefs>(() => loadReadingPrefs());
  const [offlineItems, setOfflineItems] = useState<OfflineSurahMeta[]>([]);
  const [offlineManagerOpen, setOfflineManagerOpen] = useState(false);
  const [offlineCenterTab, setOfflineCenterTab] = useState<OfflineCenterTab>('overview');
  const openOfflineCenter = useCallback((nextTab: OfflineCenterTab = 'overview') => {
    setOfflineCenterTab(nextTab);
    setOfflineManagerOpen(true);
  }, []);
  const [offlineDownloading, setOfflineDownloading] = useState(false);
  const [offlineProgress, setOfflineProgress] = useState<{ done: number; total: number } | null>(null);
  const [playingFromOffline, setPlayingFromOffline] = useState(false);
  const [activeInfoPage, setActiveInfoPage] = useState<string | null>(null);
  const [heroSearch, setHeroSearch] = useState('');
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);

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
  const helpMenuRef = useRef<HTMLDivElement | null>(null);
  const helpMenuHoverTsRef = useRef<number>(0);
  const fallbackTriedRef = useRef<Set<string>>(new Set());
  const lastCheckpointSaveRef = useRef<number>(0);
  const pendingSeekRef = useRef<number | null>(null);
  const checkpointRestoredRef = useRef(false);
  const activeReciter = activeSlot === 'primary' ? primaryReciter : secondaryReciter;
  const dark = theme === 'dark';

  // Keep <html lang> synced with active UI language
  useEffect(() => {
    document.documentElement.lang = uiLang;
  }, [uiLang]);

  // Initialize Capacitor backButton and Web popstate navigation
  useEffect(() => {
    initBackNavigation();
  }, []);

  // Back handler for mobile AppDrawer
  useEffect(() => {
    if (!drawerOpen) return;
    return registerBackHandler(() => {
      setDrawerOpen(false);
      return true;
    }, 25);
  }, [drawerOpen]);

  // Back handler for Offline Audio Manager modal
  useEffect(() => {
    if (!offlineManagerOpen) return;
    return registerBackHandler(() => {
      setOfflineManagerOpen(false);
      return true;
    }, 25);
  }, [offlineManagerOpen]);

  // Back handler for active Info Modal
  useEffect(() => {
    if (!activeInfoPage) return;
    return registerBackHandler(() => {
      setActiveInfoPage(null);
      return true;
    }, 25);
  }, [activeInfoPage]);

  // Back handler for desktop Help & Info dropdown
  useEffect(() => {
    if (!helpMenuOpen) return;
    return registerBackHandler(() => {
      setHelpMenuOpen(false);
      return true;
    }, 20);
  }, [helpMenuOpen]);

  // Default fallback navigation when hardware back button or side-swipe gesture occurs
  useEffect(() => {
    setDefaultBackFallback(() => {
      if (tab === 'quran') {
        if (quranViewMode === 'reader') {
          setQuranViewMode('directory');
          return true;
        }
      }
      return false;
    });
    return () => setDefaultBackFallback(null);
  }, [tab, quranViewMode]);

  // Close desktop Help & Info dropdown on outside click or Escape
  useEffect(() => {
    if (!helpMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (helpMenuRef.current && !helpMenuRef.current.contains(e.target as Node)) {
        setHelpMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [helpMenuOpen]);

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
      localStorage.setItem(STORAGE_TAB, tab);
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
  }, [tab, uiLang, theme, arabicSize, primaryReciter.id, secondaryReciter.id]);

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

  // Load 114 surahs on mount and hydrate saved playback checkpoint metadata (without auto-playing)
  useEffect(() => {
    fetchSurahList()
      .then((list) => {
        setSurahs(list);
        const cp = !checkpointRestoredRef.current ? loadPlaybackCheckpoint() : null;
        if (cp) {
          checkpointRestoredRef.current = true;
          const cpSurah = list.find((s) => s.number === cp.surahNumber);
          const cpReciter = RECITERS.find((r) => r.id === cp.reciterId);
          if (cpSurah) {
            setSelectedSurah(cpSurah);
            setPlayingSurah(cpSurah);
            setAudioMode(cp.audioMode);
            if (cp.ayahNumber) setActiveAyahNumber(cp.ayahNumber);
            if (cpReciter) setPrimaryReciter(cpReciter);
            return;
          }
        }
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
    async (src: string, offlineKey?: string, resumeAtSec?: number) => {
      const el = audioRef.current;
      if (!el) return;
      setAudioError(null);
      setAudioLoading(true);
      setPlayerVisible(true);
      pendingSeekRef.current =
        typeof resumeAtSec === 'number' && Number.isFinite(resumeAtSec) && resumeAtSec > 0
          ? resumeAtSec
          : null;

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
      el.volume = volume;
      el.muted = isMuted;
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
    [playbackRate, volume, isMuted, uiLang]
  );

  const playFullSurahWithReciter = useCallback(
    async (surah: SurahSummary, reciter: Reciter, resumeAtSec?: number) => {
      if (!isSurahAvailableForReciter(reciter, surah.number)) {
        setAudioLoading(false);
        setIsPlaying(false);
        setPlayerVisible(true);
        setAudioError(
          uiLang === 'bn'
            ? `${reciter.nameBn || reciter.name}-এর সংগ্রহে সূরা ${surah.englishName} উপলব্ধ নেই।`
            : `Surah ${surah.englishName} is not available in ${reciter.name}'s verified collection.`
        );
        return;
      }
      fallbackTriedRef.current = new Set();
      setPlayingSurah(surah);
      setAudioMode('surah');
      setActiveAyahNumber(null);
      setChapterTimestamps([]);
      setAudioLoading(true);
      setPlayerVisible(true);
      setListeningHistory(
        recordListeningHistory({
          reciterId: reciter.id,
          reciterName: reciter.name,
          surahNumber: surah.number,
          surahName: surah.englishName,
          audioMode: 'surah',
          ayahNumber: null,
        })
      );
      const surahKey = buildSurahAudioKey(reciter.id, surah.number);
      try {
        const cachedBlob = await getOfflineAudioBlob(surahKey);
        if (cachedBlob) {
          // Warm real verse timestamps in background if online Quran.com reciter
          if (reciter.source === 'qurancom' && reciter.quranComId) {
            fetchChapterAudioWithTimings(reciter, surah.number)
              .then((payload) => {
                if (payload.timestamps.length > 0) setChapterTimestamps(payload.timestamps);
              })
              .catch(() => {});
          }
          await startAudioSrc('', surahKey, resumeAtSec);
          return;
        }
        const payload = await fetchChapterAudioWithTimings(reciter, surah.number);
        fallbackTriedRef.current.add(payload.url);
        setChapterTimestamps(payload.timestamps);
        await startAudioSrc(payload.url, surahKey, resumeAtSec);
      } catch {
        setAudioLoading(false);
        setAudioError(
          uiLang === 'bn'
            ? 'সূরা অডিও লিংক লোড করা যায়নি।'
            : 'Could not resolve Surah audio URL.'
        );
      }
    },
    [startAudioSrc, uiLang]
  );

  const playAyahWithReciter = useCallback(
    (ayah: AyahItem, surah: SurahSummary, reciter: Reciter) => {
      if (!reciter.supportsAyahAudio) {
        void playFullSurahWithReciter(surah, reciter);
        return;
      }
      fallbackTriedRef.current = new Set();
      setPlayingSurah(surah);
      setActiveAyahNumber(ayah.numberInSurah);
      setAudioMode('ayah');
      setChapterTimestamps([]);
      setListeningHistory(
        recordListeningHistory({
          reciterId: reciter.id,
          reciterName: reciter.name,
          surahNumber: surah.number,
          surahName: surah.englishName,
          audioMode: 'ayah',
          ayahNumber: ayah.numberInSurah,
        })
      );
      const ayahKey = buildAyahAudioKey(reciter.id, ayah.number);
      void startAudioSrc(getAyahAudioUrl(reciter, ayah.number), ayahKey);
    },
    [startAudioSrc, playFullSurahWithReciter]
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

  const playQueueItem = useCallback(
    (item: AudioQueueItem, nextIdx: number) => {
      const targetSurah = surahs.find((s) => s.number === item.surahNumber);
      const targetReciter = RECITERS.find((r) => r.id === item.reciterId) ?? activeReciter;
      if (!targetSurah) return;
      setQueueIndex(nextIdx);
      setSelectedSurah(targetSurah);
      if (targetReciter.id !== activeReciter.id) {
        setPrimaryReciter(targetReciter);
        setActiveSlot('primary');
      }
      if (item.audioMode === 'ayah' && item.ayahNumberInSurah && targetReciter.supportsAyahAudio) {
        fetchSurahAyahs(targetSurah.number)
          .then((list) => {
            const ayah = list.find((a) => a.numberInSurah === item.ayahNumberInSurah) ?? list[0];
            if (ayah) playAyahWithReciter(ayah, targetSurah, targetReciter);
          })
          .catch(() => void playFullSurahWithReciter(targetSurah, targetReciter));
      } else {
        void playFullSurahWithReciter(targetSurah, targetReciter);
      }
    },
    [surahs, activeReciter, playAyahWithReciter, playFullSurahWithReciter]
  );

  const handleNext = useCallback(() => {
    // Advance active queue first when populated
    if (queue.length > 0 && queueIndex >= 0) {
      const nextQueueIdx = queueIndex + 1;
      if (nextQueueIdx < queue.length) {
        playQueueItem(queue[nextQueueIdx], nextQueueIdx);
        return;
      }
      if (repeatMode === 'playlist') {
        playQueueItem(queue[0], 0);
        return;
      }
    }

    const targetSurah = playingSurah ?? selectedSurah;
    if (!targetSurah) return;
    if (audioMode === 'ayah' && ayahs.length > 0 && activeAyahNumber !== null) {
      const nextIdx = ayahs.findIndex((a) => a.numberInSurah === activeAyahNumber) + 1;
      if (nextIdx < ayahs.length) {
        playAyahWithReciter(ayahs[nextIdx], targetSurah, activeReciter);
        return;
      }
    }
    // Skip unavailable Surahs for partial-collection reciters (e.g. Hazza Al-Balushi)
    const nextSurah = surahs.find(
      (s) => s.number > targetSurah.number && isSurahAvailableForReciter(activeReciter, s.number)
    );
    if (nextSurah) {
      setSelectedSurah(nextSurah);
      void playFullSurahWithReciter(nextSurah, activeReciter);
    } else if (repeatMode === 'playlist') {
      const firstAvailable = surahs.find((s) => isSurahAvailableForReciter(activeReciter, s.number));
      if (firstAvailable) {
        setSelectedSurah(firstAvailable);
        void playFullSurahWithReciter(firstAvailable, activeReciter);
      }
    }
  }, [
    queue,
    queueIndex,
    repeatMode,
    playQueueItem,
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
    if (queue.length > 0 && queueIndex > 0) {
      playQueueItem(queue[queueIndex - 1], queueIndex - 1);
      return;
    }

    const targetSurah = playingSurah ?? selectedSurah;
    if (!targetSurah) return;
    if (audioMode === 'ayah' && ayahs.length > 0 && activeAyahNumber !== null) {
      const prevIdx = ayahs.findIndex((a) => a.numberInSurah === activeAyahNumber) - 1;
      if (prevIdx >= 0) {
        playAyahWithReciter(ayahs[prevIdx], targetSurah, activeReciter);
        return;
      }
    }
    const prevCandidates = surahs.filter(
      (s) => s.number < targetSurah.number && isSurahAvailableForReciter(activeReciter, s.number)
    );
    const prevSurah = prevCandidates[prevCandidates.length - 1];
    if (prevSurah) {
      setSelectedSurah(prevSurah);
      void playFullSurahWithReciter(prevSurah, activeReciter);
    }
  }, [
    queue,
    queueIndex,
    playQueueItem,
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

  // Sync volume & mute state to the global audio element and persist
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = isMuted;
    }
    saveAudioVolume(volume, isMuted);
  }, [volume, isMuted]);

  // Coordinate with WordDetailModal so single-word pronunciation clips pause global playback
  useEffect(() => {
    const onPauseGlobal = () => {
      const el = audioRef.current;
      if (el && !el.paused) {
        el.pause();
        setIsPlaying(false);
      }
    };
    window.addEventListener('noorul-pause-global-audio', onPauseGlobal);
    return () => window.removeEventListener('noorul-pause-global-audio', onPauseGlobal);
  }, []);

  // Sleep timer countdown effect
  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const remaining = sleepTimerEndsAt - Date.now();
    if (remaining <= 0) {
      audioRef.current?.pause();
      setIsPlaying(false);
      setSleepTimerEndsAt(null);
      return;
    }
    const timer = window.setTimeout(() => {
      audioRef.current?.pause();
      setIsPlaying(false);
      setSleepTimerEndsAt(null);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [sleepTimerEndsAt]);

  // Keyboard shortcuts for desktop playback control (ignored inside inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!playerVisible) return;
      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = audioRef.current;
        if (el && Number.isFinite(el.duration)) {
          const next = Math.min(el.duration, el.currentTime + 10);
          el.currentTime = next;
          setCurrentTime(next);
        }
      } else if (e.key === 'ArrowLeft' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = audioRef.current;
        if (el) {
          const next = Math.max(0, el.currentTime - 10);
          el.currentTime = next;
          setCurrentTime(next);
        }
      } else if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setIsMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playerVisible, handleTogglePlay]);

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
      } ${playerVisible ? 'pb-52 md:pb-24 lg:pb-28' : 'pb-20 md:pb-10'}`}
    >
      <a
        href="#noorul-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-[#d6b36a] focus:text-[#052e24] focus:font-semibold focus:shadow-lg"
      >
        {uiLang === 'bn' ? 'মূল অংশে যান' : 'Skip to main content'}
      </a>
      <OfflineIndicator uiLang={uiLang} />

      {/* Hidden global audio element */}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          const t = el.currentTime;
          setCurrentTime(t);

          // Real Quran.com verse-segment highlighting in full-Surah mode (only when API provides timestamps)
          if (audioMode === 'surah' && chapterTimestamps.length > 0) {
            const ms = t * 1000;
            const seg = chapterTimestamps.find((s) => ms >= s.timestampFrom && ms < s.timestampTo);
            if (seg && seg.verseNumber !== activeAyahNumber) {
              setActiveAyahNumber(seg.verseNumber);
            }
          }

          // Throttled playback checkpoint persistence (~every 3s)
          const now = Date.now();
          const cpSurah = playingSurah ?? selectedSurah;
          if (cpSurah && t > 1 && now - lastCheckpointSaveRef.current >= 3000) {
            lastCheckpointSaveRef.current = now;
            const nextCp: PlaybackCheckpoint = {
              reciterId: activeReciter.id,
              surahNumber: cpSurah.number,
              audioMode,
              ayahNumber: activeAyahNumber,
              currentTime: t,
              duration: Number.isFinite(el.duration) ? el.duration : 0,
              updatedAt: new Date(now).toISOString(),
            };
            savePlaybackCheckpoint(nextCp);
            setCheckpoint(nextCp);
          }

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
                position: Math.min(t, el.duration),
              });
            } catch {
              // ignore
            }
          }
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          const dur = el.duration;
          setDuration(dur);
          const targetSurah = playingSurah ?? selectedSurah;
          if (audioMode === 'surah' && targetSurah && Number.isFinite(dur) && dur > 0) {
            setCachedSurahDuration(activeReciter.id, targetSurah.number, dur);
          }
          if (pendingSeekRef.current !== null && Number.isFinite(dur) && dur > 0) {
            const resumeAt = Math.min(Math.max(0, pendingSeekRef.current), Math.max(0, dur - 1));
            pendingSeekRef.current = null;
            el.currentTime = resumeAt;
            setCurrentTime(resumeAt);
          }
        }}
        onEnded={() => {
          // A-B ayah repeat range handling
          if (
            audioMode === 'ayah' &&
            ayahRepeatRange &&
            playingSurah?.number === ayahRepeatRange.surahNumber &&
            activeAyahNumber !== null
          ) {
            if (activeAyahNumber >= ayahRepeatRange.endAyah) {
              const nextLoop = ayahRepeatRange.completedLoops + 1;
              if (ayahRepeatRange.maxLoops === 0 || nextLoop < ayahRepeatRange.maxLoops) {
                setAyahRepeatRange({ ...ayahRepeatRange, completedLoops: nextLoop });
                const startAyah = ayahs.find((a) => a.numberInSurah === ayahRepeatRange.startAyah);
                if (startAyah && playingSurah) {
                  playAyahWithReciter(startAyah, playingSurah, activeReciter);
                  return;
                }
              } else {
                setAyahRepeatRange(null);
              }
            }
          }

          if (repeatMode === 'ayah' || repeatMode === 'surah') {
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
          // Single guarded fallback URL retry for full-Surah streams
          const targetSurah = playingSurah ?? selectedSurah;
          if (audioMode === 'surah' && targetSurah && !playingFromOffline) {
            const fallbacks = getSurahFallbackAudioUrls(activeReciter, targetSurah.number);
            const nextUrl = fallbacks.find((u) => !fallbackTriedRef.current.has(u));
            if (nextUrl) {
              fallbackTriedRef.current.add(nextUrl);
              void startAudioSrc(nextUrl);
              return;
            }
          }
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
        onOpenOfflineManager={() => openOfflineCenter('overview')}
        onOpenInfoPage={(id) => setActiveInfoPage(id)}
      />

      {/* Sticky Top Header: Deep Emerald Editorial Navigation */}
      <header
        className={`sticky top-0 z-30 pt-[env(safe-area-inset-top)] bg-[#052e24]/95 backdrop-blur-md text-[#f5f2ea] border-b border-[#d6b36a]/25 shadow-sm ${
          tab === 'quran' && quranViewMode === 'directory' ? 'hidden lg:block' : ''
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-5 lg:px-6 xl:px-8 h-14 md:h-16 flex items-center justify-between gap-1.5 sm:gap-3 lg:gap-6">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            {/* Hamburger button for Mobile & Tablet */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={uiLang === 'bn' ? 'মেনু খুলুন' : 'Open menu'}
              className="lg:hidden w-10 h-10 sm:w-11 sm:h-11 sm:-ml-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d99a]"
            >
              <Menu className="w-5 h-5 text-[#f0d99a]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('quran');
                setQuranViewMode('reader');
              }}
              className="flex items-center gap-2 sm:gap-3 min-w-0 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d99a]/70"
            >
              <img
                src="/noorul-logo-round.png"
                alt="Noorul Quran"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full shadow-md border border-[#d6b36a]/55 object-contain shrink-0"
              />
              <div className="text-left min-w-0">
                <p className="font-bold text-[13px] sm:text-base xl:text-lg leading-tight text-[#f0d99a] whitespace-nowrap">
                  {uiLang === 'bn' ? 'নূরুল কুরআন' : 'Noorul Quran'}
                </p>
                <p className="text-[11px] text-[#a8b3aa] whitespace-nowrap hidden xl:block">
                  {uiLang === 'bn'
                    ? 'কুরআন · হাদীস · লাইব্রেরি · ৭১ কারী'
                    : 'Quran · Hadith · Library · 71 Reciters'}
                </p>
              </div>
            </button>
          </div>

          {/* Desktop & 1024px Landscape Tablet Navigation */}
          <nav
            aria-label={uiLang === 'bn' ? 'প্রধান নেভিগেশন' : 'Primary navigation'}
            className="hidden lg:flex items-center gap-0.5 xl:gap-1.5 h-full relative"
          >
            {navItems.map((item) => {
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setHelpMenuOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center gap-1.5 px-2.5 xl:px-3.5 text-xs xl:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f0d99a]/60 ${
                    isActive
                      ? 'text-[#f0d99a]'
                      : 'text-[#f5f2ea]/80 hover:text-[#f5f2ea]'
                  }`}
                >
                  <span className={`hidden xl:inline-flex ${isActive ? 'text-[#d6b36a]' : 'text-[#f5f2ea]/65'}`}>
                    {item.icon}
                  </span>
                  <span>{uiLang === 'bn' ? item.labelBn : item.labelEn}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t-full bg-[#d6b36a]"
                    />
                  )}
                </button>
              );
            })}

            {/* Help & Information Accessible Mega-Dropdown */}
            <div
              ref={helpMenuRef}
              className="relative h-full flex items-center"
              onMouseEnter={() => {
                helpMenuHoverTsRef.current = Date.now();
                setHelpMenuOpen(true);
              }}
              onMouseLeave={() => setHelpMenuOpen(false)}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={helpMenuOpen}
                onClick={() => {
                  // Prevent immediate toggle-close when mouseenter just opened the menu
                  if (Date.now() - helpMenuHoverTsRef.current < 350) {
                    setHelpMenuOpen(true);
                    return;
                  }
                  setHelpMenuOpen((v) => !v);
                }}
                className={`h-full inline-flex items-center gap-1 xl:gap-1.5 px-2.5 xl:px-3.5 text-xs xl:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f0d99a]/60 ${
                  helpMenuOpen
                    ? 'text-[#f0d99a]'
                    : 'text-[#f5f2ea]/80 hover:text-[#f5f2ea]'
                }`}
              >
                <HelpCircle className="hidden xl:block w-4 h-4 text-[#d6b36a]" />
                <span>{uiLang === 'bn' ? 'সহায়তা ও তথ্য' : 'Help & Info'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-75 transition-transform duration-150 ${
                    helpMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <div
                role="menu"
                aria-hidden={!helpMenuOpen}
                className={`absolute right-0 top-full pt-1.5 w-[490px] max-w-[92vw] z-50 transition-all duration-150 origin-top-right ${
                  helpMenuOpen
                    ? 'opacity-100 visible scale-100 pointer-events-auto'
                    : 'opacity-0 invisible scale-95 pointer-events-none'
                }`}
              >
                <div
                  className={`rounded-2xl border shadow-2xl p-5 font-bengali ${
                    dark
                      ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                      : 'bg-[#ffffff] border-[#052e24]/12 text-[#052e24]'
                  }`}
                >
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-3">
                      {INFO_GROUPS.filter((g) => g.id !== 'legal').map((group) => (
                        <div key={group.id} className="space-y-1.5">
                          <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777f79] dark:text-[#a8b3aa]">
                            {uiLang === 'bn' ? group.labelBn : group.labelEn}
                          </p>
                          <div className="space-y-0.5">
                            {INFO_PAGES.filter((p) => p.group === group.id).map((item) => (
                              <button
                                key={item.id}
                                role="menuitem"
                                type="button"
                                tabIndex={helpMenuOpen ? 0 : -1}
                                onClick={() => {
                                  setActiveInfoPage(item.id);
                                  setHelpMenuOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-2 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b36a]/60 ${
                                  dark ? 'hover:bg-white/8' : 'hover:bg-[#f8f6f0]'
                                }`}
                              >
                                <p className="text-[13px] font-bold leading-snug">
                                  {uiLang === 'bn' ? item.labelBn : item.labelEn}
                                </p>
                                <p className="text-[11px] text-[#777f79] dark:text-[#a8b3aa] leading-snug line-clamp-1 mt-0.5">
                                  {uiLang === 'bn' ? item.descBn : item.descEn}
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 border-l border-current/10 pl-4">
                      {INFO_GROUPS.filter((g) => g.id === 'legal').map((group) => (
                        <div key={group.id} className="space-y-1.5">
                          <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#777f79] dark:text-[#a8b3aa]">
                            {uiLang === 'bn' ? group.labelBn : group.labelEn}
                          </p>
                          <div className="space-y-0.5">
                            {INFO_PAGES.filter((p) => p.group === group.id).map((item) => (
                              <button
                                key={item.id}
                                role="menuitem"
                                type="button"
                                tabIndex={helpMenuOpen ? 0 : -1}
                                onClick={() => {
                                  setActiveInfoPage(item.id);
                                  setHelpMenuOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-2 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6b36a]/60 ${
                                  dark ? 'hover:bg-white/8' : 'hover:bg-[#f8f6f0]'
                                }`}
                              >
                                <p className="text-[13px] font-bold leading-snug">
                                  {uiLang === 'bn' ? item.labelBn : item.labelEn}
                                </p>
                                <p className="text-[11px] text-[#777f79] dark:text-[#a8b3aa] leading-snug line-clamp-1 mt-0.5">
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
              onClick={() => openOfflineCenter('overview')}
              aria-label={uiLang === 'bn' ? 'অফলাইন সেন্টার' : 'Offline Center'}
              title={uiLang === 'bn' ? 'অফলাইন সেন্টার (সব অফলাইন)' : 'Offline Center (Save offline)'}
              className="w-10 h-10 sm:w-auto sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-[#d6b36a]/30 text-xs font-semibold cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d99a]"
            >
              <HardDrive className="w-4 h-4 text-[#d6b36a] shrink-0" />
              <span className="hidden sm:inline font-bengali">
                {uiLang === 'bn' ? 'অফলাইন' : 'Offline'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setUiLang((l) => (l === 'bn' ? 'en' : 'bn'))}
              aria-label={uiLang === 'bn' ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
              className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[40px] px-2 sm:px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-[#d6b36a]/30 text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d99a]"
            >
              <Languages className="w-3.5 h-3.5 text-[#d6b36a] shrink-0" />
              <span>{uiLang === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={uiLang === 'bn' ? 'থিম পরিবর্তন করুন' : 'Toggle theme'}
              className="w-10 h-10 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0d99a]"
            >
              {dark ? <Sun className="w-4 h-4 text-[#f0d99a]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Dedicated Tablet Portrait Navigation Strip (768px–1023px) */}
        <nav
          aria-label={uiLang === 'bn' ? 'ট্যাবলেট নেভিগেশন' : 'Tablet navigation'}
          className="hidden md:flex lg:hidden items-stretch justify-around border-t border-white/10 px-3 bg-[#052e24]"
        >
          {navItems.map((item) => {
            const isActive = tab === item.id;
            const shortBn =
              item.id === 'lifestyle'
                ? 'লাইফস্টাইল'
                : item.id === 'bookmarks'
                  ? `বুকমার্ক (${bookmarks.length})`
                  : item.labelBn;
            const shortEn =
              item.id === 'lifestyle' ? 'Lifestyle' : item.labelEn;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex-1 min-h-[44px] px-2 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f0d99a]/60 ${
                  isActive ? 'text-[#f0d99a]' : 'text-[#f5f2ea]/78 hover:text-[#f5f2ea]'
                }`}
              >
                <span className={isActive ? 'text-[#d6b36a]' : 'text-[#f5f2ea]/65'}>{item.icon}</span>
                <span className="truncate font-bengali">{uiLang === 'bn' ? shortBn : shortEn}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-3 h-[2.5px] rounded-t-full bg-[#d6b36a]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Premium Islamic Architectural Calligraphy Hero */}
      {tab === 'quran' && quranViewMode === 'reader' && (
        <IslamicCalligraphyHero
          uiLang={uiLang}
          surahs={surahs}
          selectedSurah={selectedSurah}
          activeReciter={activeReciter}
          heroSearch={heroSearch}
          onChangeHeroSearch={setHeroSearch}
          onSelectSurahFromSearch={(s) => {
            setSelectedSurah(s);
            setHeroSearch('');
            setQuranViewMode('reader');
            document.getElementById('noorul-main-content')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onScrollToReader={() => {
            document.getElementById('noorul-main-content')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onListenRecitation={playFullSurahWithReciter}
          onOpenReciters={() => {
            setTab('reciters');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenDirectory={() => {
            setQuranViewMode('directory');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {/* Main Content */}
      <main
        id="noorul-main-content"
        className={`max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 xl:px-8 ${
          tab === 'quran' && quranViewMode === 'directory' ? 'pt-3 lg:pt-8 pb-8' : 'py-5 sm:py-7 lg:py-8'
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
            onOpenOfflineCenter={() => openOfflineCenter('tafsir')}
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
            onSwapReciters={() => {
              const prevPrimary = primaryReciter;
              setPrimaryReciter(secondaryReciter);
              setSecondaryReciter(prevPrimary);
              setActiveSlot((s) => (s === 'primary' ? 'secondary' : 'primary'));
            }}
            onAuditionReciter={(r) => {
              const target = selectedSurah ?? surahs[0];
              if (target) {
                const chosen = isSurahAvailableForReciter(r, target.number)
                  ? target
                  : surahs.find((s) => isSurahAvailableForReciter(r, s.number)) ?? target;
                setPrimaryReciter(r);
                setActiveSlot('primary');
                void playFullSurahWithReciter(chosen, r);
              }
            }}
            onPlaySurah={(s, r) => {
              setSelectedSurah(s);
              setPrimaryReciter(r);
              setActiveSlot('primary');
              void playFullSurahWithReciter(s, r);
            }}
            onPlayAllForReciter={(r) => {
              const availableNums = getAvailableSurahNumbers(r);
              const items: AudioQueueItem[] = availableNums.map((num, idx) => ({
                id: `all_${r.id}_${num}_${Date.now()}_${idx}`,
                reciterId: r.id,
                surahNumber: num,
                audioMode: 'surah',
                addedAt: Date.now() + idx,
              }));
              setQueue(items);
              setQueueIndex(0);
              setPrimaryReciter(r);
              setActiveSlot('primary');
              const firstSurah = surahs.find((s) => s.number === availableNums[0]);
              if (firstSurah) {
                setSelectedSurah(firstSurah);
                void playFullSurahWithReciter(firstSurah, r);
              }
            }}
            onTogglePlay={handleTogglePlay}
            selectedSurah={selectedSurah}
            surahs={surahs}
            playingReciterId={playerVisible ? activeReciter.id : null}
            playingSurahNumber={playerVisible ? playingSurah?.number ?? null : null}
            isPlaying={isPlaying}
            favoriteReciterIds={favoriteReciterIds}
            favoriteSurahNumbers={favoriteSurahNumbers}
            listeningHistory={listeningHistory}
            customPlaylists={customPlaylists}
            checkpoint={checkpoint}
            offlineItems={offlineItems}
            onToggleFavoriteReciter={(profileId) =>
              setFavoriteReciterIds(toggleFavoriteReciterId(profileId))
            }
            onToggleFavoriteSurah={(num) =>
              setFavoriteSurahNumbers(toggleFavoriteSurahNumber(num))
            }
            onResumeCheckpoint={() => {
              if (!checkpoint) return;
              const s = surahs.find((x) => x.number === checkpoint.surahNumber);
              const r = RECITERS.find((x) => x.id === checkpoint.reciterId) ?? primaryReciter;
              if (!s) return;
              setSelectedSurah(s);
              setPrimaryReciter(r);
              setActiveSlot('primary');
              void playFullSurahWithReciter(s, r, checkpoint.currentTime);
            }}
            onClearHistory={() => {
              clearListeningHistory();
              setListeningHistory([]);
            }}
            onAddToQueue={(s, r) => {
              setQueue((prev) => [
                ...prev,
                {
                  id: `q_${r.id}_${s.number}_${Date.now()}`,
                  reciterId: r.id,
                  surahNumber: s.number,
                  audioMode: 'surah',
                  addedAt: Date.now(),
                },
              ]);
              setPlayerVisible(true);
            }}
            onPlayPlaylist={(items) => {
              if (items.length === 0) return;
              setQueue(items);
              playQueueItem(items[0], 0);
            }}
            onCreatePlaylist={(name) => setCustomPlaylists(createCustomPlaylist(name))}
            onDeletePlaylist={(id) => setCustomPlaylists(deleteCustomPlaylist(id))}
            onAddToPlaylist={(plId, s, r) =>
              setCustomPlaylists(
                addItemToCustomPlaylist(plId, {
                  reciterId: r.id,
                  surahNumber: s.number,
                  audioMode: 'surah',
                })
              )
            }
            onRemovePlaylistItem={(plId, itemId) =>
              setCustomPlaylists(removeItemFromCustomPlaylist(plId, itemId))
            }
            onMovePlaylistItem={(plId, from, to) =>
              setCustomPlaylists(reorderCustomPlaylistItems(plId, from, to))
            }
            onDownloadSurahOffline={async (s, r) => {
              const url = await resolveSurahAudioUrl(r, s.number);
              const blob = await fetchAudioViaProxy(url);
              await saveOfflineAudioBlob(buildSurahAudioKey(r.id, s.number), blob);
              await saveOfflineSurahMeta({
                key: buildSurahMetaKey(r.id, s.number, 'surah'),
                reciterId: r.id,
                reciterName: r.name,
                surahNumber: s.number,
                surahName: s.englishName,
                mode: 'surah',
                totalSizeBytes: blob.size,
                itemCount: 1,
                savedAt: new Date().toISOString(),
              });
              await refreshOfflineItems();
            }}
            onOpenOfflineManager={() => setOfflineManagerOpen(true)}
          />
        )}

        {tab === 'hadith' && (
          <HadithView
            uiLang={uiLang}
            dark={dark}
            onOpenOfflineCenter={() => openOfflineCenter('hadith')}
          />
        )}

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
                  <p dir="rtl" lang="ar" className="font-arabic text-2xl text-right leading-[2.1]">
                    {b.arabicSnippet}
                  </p>
                  <p className="font-bengali text-sm opacity-85 leading-[1.8]">{b.translationSnippet}</p>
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
          surahs={surahs}
          activeAyahNumber={activeAyahNumber}
          totalAyahs={ayahs.length || playingSurah?.numberOfAyahs || 0}
          audioMode={audioMode}
          onChangeAudioMode={(mode) => {
            setAudioMode(mode);
            const target = playingSurah ?? selectedSurah;
            if (!target) return;
            if (mode === 'surah') {
              void playFullSurahWithReciter(target, activeReciter);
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
          repeatMode={repeatMode}
          onCycleRepeatMode={() =>
            setRepeatMode((prev) => {
              if (prev === 'none') return audioMode === 'ayah' ? 'ayah' : 'surah';
              if (prev === 'ayah' || prev === 'surah') return 'playlist';
              return 'none';
            })
          }
          volume={volume}
          isMuted={isMuted}
          onChangeVolume={(v) => {
            setVolume(v);
            if (v > 0 && isMuted) setIsMuted(false);
          }}
          onToggleMute={() => setIsMuted((m) => !m)}
          sleepTimerEndsAt={sleepTimerEndsAt}
          onSetSleepTimer={(min) =>
            setSleepTimerEndsAt(min > 0 ? Date.now() + min * 60_000 : null)
          }
          queue={queue}
          queueIndex={queueIndex}
          onPlayQueueItem={(item, idx) => playQueueItem(item, idx)}
          onRemoveQueueItem={(idx) =>
            setQueue((prev) => prev.filter((_, i) => i !== idx))
          }
          onMoveQueueItem={(from, to) =>
            setQueue((prev) => {
              if (from < 0 || to < 0 || from >= prev.length || to >= prev.length) return prev;
              const next = [...prev];
              const [moved] = next.splice(from, 1);
              next.splice(to, 0, moved);
              return next;
            })
          }
          onClearQueue={() => {
            setQueue([]);
            setQueueIndex(-1);
          }}
          ayahRepeatRange={ayahRepeatRange}
          onSetAyahRepeatRange={setAyahRepeatRange}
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
          onToggleRepeat={() =>
            setRepeatMode((prev) =>
              prev === 'none' ? (audioMode === 'ayah' ? 'ayah' : 'surah') : 'none'
            )
          }
          onClose={() => setPlayerVisible(false)}
          playingFromOffline={playingFromOffline}
          offlineCount={offlineItems.length}
          onOpenOfflineManager={() => openOfflineCenter('audio')}
        />
      )}

      <OfflineCenterModal
        open={offlineManagerOpen}
        onClose={() => setOfflineManagerOpen(false)}
        uiLang={uiLang}
        dark={dark}
        initialTab={offlineCenterTab}
        offlineAudioItems={offlineItems}
        onPlayOfflineAudio={handlePlayOfflineMeta}
        onDeleteOfflineAudio={(item) => void handleDeleteOfflineMeta(item)}
      />

      {/* Native Android-style Fixed Bottom Navigation Bar (Mobile < 768px only) */}
      <nav
        aria-label={uiLang === 'bn' ? 'মোবাইল নেভিগেশন' : 'Mobile navigation'}
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t min-h-[64px] pb-[env(safe-area-inset-bottom)] flex items-stretch justify-around px-0.5 backdrop-blur-md ${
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
            { id: 'library', bn: 'লাইব্রেরি', en: 'Library', icon: <Library className="w-5 h-5" /> },
            { id: 'lifestyle', bn: 'লাইফস্টাইল', en: 'Lifestyle', icon: <MoonStar className="w-5 h-5" /> },
            {
              id: 'bookmarks',
              bn: 'বুকমার্ক',
              en: 'Saved',
              icon: <Bookmark className="w-5 h-5" />,
            },
          ] as Array<{ id: AppTab; bn: string; en: string; icon: React.ReactNode }>
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 py-1.5 px-0.5 transition cursor-pointer min-w-0 ${
                active ? 'text-[#f0d99a]' : 'text-[#a8b3aa] hover:text-[#f5f2ea]'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#d6b36a]" />
              )}
              <span
                className={`px-2.5 py-0.5 rounded-full transition ${
                  active ? 'bg-[#d6b36a]/20 text-[#f0d99a]' : ''
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[10px] font-semibold font-bengali leading-tight truncate max-w-full">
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
        dark={dark}
        onSelectTab={setTab}
        onOpenInfoPage={(id) => setActiveInfoPage(id)}
        onToggleLang={() => setUiLang((l) => (l === 'bn' ? 'en' : 'bn'))}
        onToggleDark={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenOfflineAudio={() => setOfflineManagerOpen(true)}
      />
    </div>
  );
}
