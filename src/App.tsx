import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  BookText,
  HardDrive,
  Headphones,
  HelpCircle,
  Home,
  ChevronDown,
  Languages,
  Library,
  Lightbulb,
  Menu,
  Moon,
  MoonStar,
  ScrollText,
  Sun,
  X,
} from 'lucide-react';
import { AppSplashScreen } from './components/AppSplashScreen';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { useI18n } from './i18n/I18nContext';
import { IslamicCalligraphyHero } from './components/IslamicCalligraphyHero';
import type { LifestyleModuleId } from './features/islamic-lifestyle/shared/types';
import { PrayerAlertMonitor } from './features/islamic-lifestyle/shared/PrayerAlertMonitor';
import { DailyReminderMonitor } from './components/DailyReminderMonitor';
import { Footer } from './components/Footer';
import { INFO_GROUPS, INFO_PAGES } from './lib/infoCenterData';
import { JumpToAyahSheet } from './components/JumpToAyahSheet';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileHomeView } from './components/MobileHomeView';
import type { MushafScriptMode } from './components/MushafView';
import type { OfflineCenterTab } from './components/OfflineCenterModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuickToolsDrawer, ReaderBottomToolbar } from './components/ReaderEnhancements';
import { SideMenuDrawer, type SecondaryPageId } from './components/SideMenuDrawer';
import { SurahDirectoryView } from './components/SurahDirectoryView';

// Lazy-loaded heavy views & modals to keep initial app shell fast on mobile/offline
const CollectionView = lazy(() =>
  import('./components/CollectionView').then((m) => ({ default: m.CollectionView }))
);
const DownloadManagerView = lazy(() =>
  import('./components/DownloadManagerView').then((m) => ({ default: m.DownloadManagerView }))
);
const HadithView = lazy(() =>
  import('./components/HadithView').then((m) => ({ default: m.HadithView }))
);
const IslamicLifestyleView = lazy(() =>
  import('./features/islamic-lifestyle/IslamicLifestyleView').then((m) => ({
    default: m.IslamicLifestyleView,
  }))
);
const InfoModal = lazy(() =>
  import('./components/InfoModal').then((m) => ({ default: m.InfoModal }))
);
const LibraryView = lazy(() =>
  import('./components/LibraryView').then((m) => ({ default: m.LibraryView }))
);
const MemorizationView = lazy(() =>
  import('./components/MemorizationView').then((m) => ({ default: m.MemorizationView }))
);
const MushafView = lazy(() =>
  import('./components/MushafView').then((m) => ({ default: m.MushafView }))
);
const OfflineCenterModal = lazy(() =>
  import('./components/OfflineCenterModal').then((m) => ({ default: m.OfflineCenterModal }))
);
const QuranicDuasView = lazy(() =>
  import('./components/QuranicDuasView').then((m) => ({ default: m.QuranicDuasView }))
);
const QuranReader = lazy(() =>
  import('./components/QuranReader').then((m) => ({ default: m.QuranReader }))
);
const RecitersView = lazy(() =>
  import('./components/RecitersView').then((m) => ({ default: m.RecitersView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const TajweedGuideView = lazy(() =>
  import('./components/TajweedGuideView').then((m) => ({ default: m.TajweedGuideView }))
);
const ShareQrModal = lazy(() =>
  import('./components/ShareQrModal').then((m) => ({ default: m.ShareQrModal }))
);
const SubjectQuranView = lazy(() =>
  import('./components/SubjectQuranView').then((m) => ({ default: m.SubjectQuranView }))
);
const AboutAppView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.AboutAppView }))
);
const AboutTafsirView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.AboutTafsirView }))
);
const AcknowledgementsView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.AcknowledgementsView }))
);
const BugReportView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.BugReportView }))
);
const ContactUsView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.ContactUsView }))
);
const DailyAyahView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.DailyAyahView }))
);
const HelpUsView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.HelpUsView }))
);
const LastReadView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.LastReadView }))
);
const MosqueFinderView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.MosqueFinderView }))
);
const PrivacyPolicyView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.PrivacyPolicyView }))
);
const ProjectsView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.ProjectsView }))
);
const QuranInfoView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.QuranInfoView }))
);
const ShaanENuzulView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.ShaanENuzulView }))
);
const SupportView = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.SupportView }))
);
import {
  loadSelectedTranslationIds,
  saveSelectedTranslationIds,
} from './lib/quranTranslations';
import {
  clearLastReadHistory,
  DEFAULT_FAVOURITES_FOLDER,
  loadAppSettings,
  loadFolderBookmarks,
  loadFolders,
  loadLastReadHistory,
  loadMemorizationPlans,
  loadNotes,
  loadPins,
  loadQuickAccessSurahs,
  recordLastRead,
  saveAppSettings,
  saveFolderBookmarks,
  saveFolders,
  saveMemorizationPlans,
  saveNotes,
  savePins,
  saveQuickAccessSurahs,
  type AppSettingsPrefs,
  type AyahNote,
  type BookmarkFolder,
  type FolderBookmark,
  type LastReadEntry,
  type MemorizationPlan,
  type PinnedAyah,
} from './lib/quranCollections';
import { getSurahBnName, toBnDigits } from './lib/quranMeta';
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
  fetchAyahAudioTimingsForSurah,
  fetchChapterAudioWithTimings,
  fetchSurahAyahs,
  fetchSurahList,
  getAyahAudioUrl,
  getSurahFallbackAudioUrls,
  resolveSurahAudioUrl,
  setCachedSurahDuration,
} from './lib/quranApi';
import {
  findVerseSegmentAtMs,
  findWordRangeAtMs,
  getVerifiedAyahRecitationId,
  hasReciterWordSyncForMode,
} from './lib/wordTimingSync';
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
import {
  hasSavedReadingPrefs,
  loadReadingPrefs,
  saveReadingPrefs,
  type ReadingPrefs,
} from './lib/readingPrefs';
import {
  initBackNavigation,
  registerBackHandler,
  setDefaultBackFallback,
} from './lib/backNavigation';
import { resolveAyahLoopOnEnded } from './lib/abLoop';
import { useDialogA11y } from './lib/useDialogA11y';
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

const VALID_TABS: AppTab[] = [
  'home',
  'subjects',
  'collections',
  'memorization',
  'quran',
  'reciters',
  'hadith',
  'library',
  'lifestyle',
  'bookmarks',
];

export default function App() {
  const [tab, setTab] = useState<AppTab>(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const queryTab = params.get('tab') as AppTab | null;
        if (queryTab && VALID_TABS.includes(queryTab)) {
          return queryTab;
        }
      }
      const saved = localStorage.getItem(STORAGE_TAB) as AppTab | null;
      if (saved && VALID_TABS.includes(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'home';
  });
  const { lang: uiLang, setLang: setUiLang, toggleLang } = useI18n();
  const [theme, setTheme] = useState<ReadingTheme>('light');

  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<SurahSummary | null>(null);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [loadingSurah, setLoadingSurah] = useState(true);
  const [surahError, setSurahError] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const [bootReady, setBootReady] = useState(false);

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
  const [ayahTimingsMap, setAyahTimingsMap] = useState<
    Record<number, import('./types').AyahAudioTimingEntry>
  >({});
  const [activeWordRange, setActiveWordRange] = useState<{
    ayahNumber: number;
    startWord: number;
    endWord: number;
  } | null>(null);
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
  const arabicSize = readingPrefs.arabicSize;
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

  const [secondaryPage, setSecondaryPage] = useState<SecondaryPageId | null>(null);
  const [downloadSubView, setDownloadSubView] = useState<'main' | 'translations' | 'mushaf' | 'qari'>('main');
  const [mushafMode, setMushafMode] = useState<MushafScriptMode>('hafezi');
  const [selectedTranslationIds, setSelectedTranslationIds] = useState<string[]>(() =>
    loadSelectedTranslationIds()
  );
  const [jumpSheetOpen, setJumpSheetOpen] = useState(false);
  const [shareQrOpen, setShareQrOpen] = useState(false);
  const [quickToolsOpen, setQuickToolsOpen] = useState(false);
  const [jumpToAyah, setJumpToAyah] = useState<{
    surahNumber: number;
    ayahNumber: number;
    openTafsir?: boolean;
    nonce: number;
  } | null>(null);
  const [lifestyleModule, setLifestyleModule] = useState<{
    id: LifestyleModuleId;
    subTab?: string;
    nonce: number;
  } | null>(null);

  const [folders, setFolders] = useState<BookmarkFolder[]>(() => loadFolders());
  const [folderBookmarks, setFolderBookmarks] = useState<FolderBookmark[]>(() =>
    loadFolderBookmarks()
  );
  const [pins, setPins] = useState<PinnedAyah[]>(() => loadPins());
  const [notes, setNotes] = useState<AyahNote[]>(() => loadNotes());
  const [quickAccessSurahs, setQuickAccessSurahs] = useState<number[]>(() =>
    loadQuickAccessSurahs()
  );
  const [lastReadHistory, setLastReadHistory] = useState<LastReadEntry[]>(() =>
    loadLastReadHistory()
  );
  const [memoPlans, setMemoPlans] = useState<MemorizationPlan[]>(() => loadMemorizationPlans());
  const [appSettings, setAppSettings] = useState<AppSettingsPrefs>(() => loadAppSettings());
  const [readerNoteDraft, setReaderNoteDraft] = useState<{
    surah: SurahSummary;
    ayah: AyahItem;
    title: string;
    body: string;
  } | null>(null);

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
  const readerNoteRef = useRef<HTMLDivElement | null>(null);
  const helpMenuRef = useRef<HTMLDivElement | null>(null);
  const closeReaderNote = useCallback(() => setReaderNoteDraft(null), []);
  useDialogA11y(Boolean(readerNoteDraft), readerNoteRef, closeReaderNote);
  const helpMenuHoverTsRef = useRef<number>(0);
  const fallbackTriedRef = useRef<Set<string>>(new Set());
  const lastCheckpointSaveRef = useRef<number>(0);
  const pendingSeekRef = useRef<number | null>(null);
  const checkpointRestoredRef = useRef(false);
  const prefsLoadedRef = useRef(false);
  const playRequestIdRef = useRef<number>(0);
  const chapterTimestampsRef = useRef<VerseTimingSegment[]>([]);
  const ayahTimingsMapRef = useRef<Record<number, import('./types').AyahAudioTimingEntry>>({});
  const audioModeRef = useRef<'ayah' | 'surah'>('ayah');
  const activeAyahNumberRef = useRef<number | null>(null);
  const activeWordRangeRef = useRef<{
    ayahNumber: number;
    startWord: number;
    endWord: number;
  } | null>(null);
  const repeatModeRef = useRef<AudioRepeatMode>('none');
  const ayahFallbackUrlRef = useRef<string | null>(null);
  const activeReciter = activeSlot === 'primary' ? primaryReciter : secondaryReciter;
  const dark = theme === 'dark';

  useEffect(() => {
    chapterTimestampsRef.current = chapterTimestamps;
  }, [chapterTimestamps]);

  useEffect(() => {
    ayahTimingsMapRef.current = ayahTimingsMap;
  }, [ayahTimingsMap]);

  useEffect(() => {
    audioModeRef.current = audioMode;
  }, [audioMode]);

  useEffect(() => {
    activeAyahNumberRef.current = activeAyahNumber;
  }, [activeAyahNumber]);

  useEffect(() => {
    activeWordRangeRef.current = activeWordRange;
  }, [activeWordRange]);

  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);

  // Initialize Capacitor backButton and Web popstate navigation
  useEffect(() => {
    initBackNavigation();
  }, []);

  // Back handler for mobile SideMenuDrawer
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

  // Back handlers for Jump sheet, Share QR, Quick Tools, Reader Note modal, and Secondary pages
  useEffect(() => {
    if (!jumpSheetOpen) return;
    return registerBackHandler(() => {
      setJumpSheetOpen(false);
      return true;
    }, 26);
  }, [jumpSheetOpen]);

  useEffect(() => {
    if (!shareQrOpen) return;
    return registerBackHandler(() => {
      setShareQrOpen(false);
      return true;
    }, 26);
  }, [shareQrOpen]);

  useEffect(() => {
    if (!quickToolsOpen) return;
    return registerBackHandler(() => {
      setQuickToolsOpen(false);
      return true;
    }, 25);
  }, [quickToolsOpen]);

  useEffect(() => {
    if (!readerNoteDraft) return;
    return registerBackHandler(() => {
      setReaderNoteDraft(null);
      return true;
    }, 26);
  }, [readerNoteDraft]);

  useEffect(() => {
    if (!secondaryPage) return;
    return registerBackHandler(() => {
      setSecondaryPage(null);
      return true;
    }, 20);
  }, [secondaryPage]);

  // Default fallback navigation when hardware back button or side-swipe gesture occurs
  useEffect(() => {
    setDefaultBackFallback(() => {
      if (secondaryPage) {
        setSecondaryPage(null);
        return true;
      }
      if (tab === 'quran') {
        setTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      return false;
    });
    return () => setDefaultBackFallback(null);
  }, [tab, quranViewMode, secondaryPage]);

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

  // Load saved preferences once (uiLang is initialized synchronously in I18nProvider)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS);
      if (raw) {
        const p = JSON.parse(raw) as {
          uiLang?: UiLang;
          theme?: ReadingTheme;
          arabicSize?: number;
          primaryId?: string;
          secondaryId?: string;
        };
        if (p.theme) setTheme(p.theme);
        if (typeof p.arabicSize === 'number' && !hasSavedReadingPrefs()) {
          const clamped = Math.min(48, Math.max(20, p.arabicSize));
          setReadingPrefs((prev) => ({ ...prev, arabicSize: clamped }));
        }
        const pr = RECITERS.find((r) => r.id === p.primaryId);
        const sr = RECITERS.find((r) => r.id === p.secondaryId);
        if (pr) setPrimaryReciter(pr);
        if (sr) setSecondaryReciter(sr);
      }
    } catch {
      // ignore corrupted storage
    } finally {
      prefsLoadedRef.current = true;
    }
  }, []);

  // Persist preferences without clobbering stored values before initial hydration
  useEffect(() => {
    if (!prefsLoadedRef.current) return;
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

  // Sync Tailwind dark:* utilities & theme-emerald CSS tokens with active theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('theme-emerald', theme === 'emerald');
  }, [theme]);

  // Global screen wake lock synced with appSettings.keepScreenOn & page visibility
  useEffect(() => {
    if (!appSettings.keepScreenOn) return;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) return;

    let cancelled = false;
    let sentinel: { release: () => Promise<void> } | null = null;

    const acquire = async () => {
      try {
        const s = await nav.wakeLock!.request('screen');
        if (cancelled) {
          void s.release().catch(() => {});
        } else {
          sentinel = s;
        }
      } catch {
        // WakeLock blocked or unsupported in background/battery-saver mode
      }
    };

    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisChange);
      if (sentinel) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [appSettings.keepScreenOn]);

  // Persist bookmarks & new collection store
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOOKMARKS, JSON.stringify(bookmarks));
    } catch {
      // ignore quota errors
    }
  }, [bookmarks]);

  useEffect(() => {
    saveFolders(folders);
  }, [folders]);

  useEffect(() => {
    saveFolderBookmarks(folderBookmarks);
  }, [folderBookmarks]);

  useEffect(() => {
    savePins(pins);
  }, [pins]);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    saveQuickAccessSurahs(quickAccessSurahs);
  }, [quickAccessSurahs]);

  useEffect(() => {
    saveMemorizationPlans(memoPlans);
  }, [memoPlans]);

  useEffect(() => {
    saveAppSettings(appSettings);
  }, [appSettings]);

  // Persist reading & font customization preferences
  useEffect(() => {
    saveReadingPrefs(readingPrefs);
  }, [readingPrefs]);

  // Persist selected translations
  useEffect(() => {
    saveSelectedTranslationIds(selectedTranslationIds);
  }, [selectedTranslationIds]);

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
      })
      .finally(() => {
        setBootReady(true);
      });
  }, []);

  // Silently warm Hadith metadata & Bukhari Ch.1 in the background after initial paint
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('./components/HadithView')
        .then((m) => m.prefetchHadithData())
        .catch(() => {});
    }, 2500);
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

  const resolveSurahAyahs = useCallback(
    async (surahNumber: number): Promise<AyahItem[]> => {
      if (selectedSurah?.number === surahNumber && ayahs.length > 0) {
        return ayahs;
      }
      return fetchSurahAyahs(surahNumber);
    },
    [selectedSurah?.number, ayahs]
  );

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

  const syncHighlightFromMs = useCallback((ms: number) => {
    if (!Number.isFinite(ms) || ms < 0) return;

    if (audioModeRef.current === 'surah') {
      const timestamps = chapterTimestampsRef.current;
      if (timestamps.length === 0) {
        if (activeWordRangeRef.current !== null) {
          activeWordRangeRef.current = null;
          setActiveWordRange(null);
        }
        return;
      }

      const seg = findVerseSegmentAtMs(timestamps, ms);
      if (!seg) return;

      // In Full-Surah mode with Repeat Ayah active, smoothly loop the active Ayah boundary
      const curAyahRef = activeAyahNumberRef.current;
      if (
        repeatModeRef.current === 'ayah' &&
        curAyahRef != null &&
        seg.verseNumber !== curAyahRef
      ) {
        const loopSeg = timestamps.find((s) => s.verseNumber === curAyahRef);
        const el = audioRef.current;
        if (loopSeg && el && ms >= loopSeg.timestampTo - 30) {
          const nextSec = Math.max(0, loopSeg.timestampFrom / 1000);
          el.currentTime = nextSec;
          return;
        }
      }

      if (seg.verseNumber !== curAyahRef) {
        activeAyahNumberRef.current = seg.verseNumber;
        setActiveAyahNumber(seg.verseNumber);
      }

      const nextWord = seg.hasValidWordSync ? findWordRangeAtMs(seg.wordSegments, ms) : null;
      const prev = activeWordRangeRef.current;
      if (nextWord) {
        if (
          !prev ||
          prev.ayahNumber !== seg.verseNumber ||
          prev.startWord !== nextWord.startWord ||
          prev.endWord !== nextWord.endWord
        ) {
          const updated = {
            ayahNumber: seg.verseNumber,
            startWord: nextWord.startWord,
            endWord: nextWord.endWord,
          };
          activeWordRangeRef.current = updated;
          setActiveWordRange(updated);
        }
      } else if (prev !== null) {
        activeWordRangeRef.current = null;
        setActiveWordRange(null);
      }
      return;
    }

    // Ayah-by-Ayah mode
    const curAyah = activeAyahNumberRef.current;
    if (curAyah == null) {
      if (activeWordRangeRef.current !== null) {
        activeWordRangeRef.current = null;
        setActiveWordRange(null);
      }
      return;
    }
    const entry = ayahTimingsMapRef.current[curAyah];
    const nextWord = entry?.hasValidWordSync ? findWordRangeAtMs(entry.wordSegments, ms) : null;
    const prev = activeWordRangeRef.current;
    if (nextWord) {
      if (
        !prev ||
        prev.ayahNumber !== curAyah ||
        prev.startWord !== nextWord.startWord ||
        prev.endWord !== nextWord.endWord
      ) {
        const updated = {
          ayahNumber: curAyah,
          startWord: nextWord.startWord,
          endWord: nextWord.endWord,
        };
        activeWordRangeRef.current = updated;
        setActiveWordRange(updated);
      }
    } else if (prev !== null) {
      activeWordRangeRef.current = null;
      setActiveWordRange(null);
    }
  }, []);

  // Frame-accurate audio clock loop (active ONLY while playing; zero wasted re-renders when word doesn't change)
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const el = audioRef.current;
      if (el && !el.paused) {
        syncHighlightFromMs(el.currentTime * 1000);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, syncHighlightFromMs]);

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
      const reqId = ++playRequestIdRef.current;
      fallbackTriedRef.current = new Set();
      ayahFallbackUrlRef.current = null;
      setAyahRepeatRange(null);
      setPlayingSurah(surah);
      setAudioMode('surah');
      audioModeRef.current = 'surah';
      setActiveAyahNumber(null);
      activeAyahNumberRef.current = null;
      setActiveWordRange(null);
      activeWordRangeRef.current = null;
      setChapterTimestamps([]);
      chapterTimestampsRef.current = [];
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
        if (playRequestIdRef.current !== reqId) return;
        if (cachedBlob) {
          if (reciter.source === 'qurancom' && reciter.quranComId) {
            fetchChapterAudioWithTimings(reciter, surah.number)
              .then((payload) => {
                if (playRequestIdRef.current !== reqId) return;
                if (payload.timestamps.length > 0) {
                  chapterTimestampsRef.current = payload.timestamps;
                  setChapterTimestamps(payload.timestamps);
                }
              })
              .catch(() => {});
          }
          await startAudioSrc('', surahKey, resumeAtSec);
          return;
        }
        const payload = await fetchChapterAudioWithTimings(reciter, surah.number);
        if (playRequestIdRef.current !== reqId) return;
        fallbackTriedRef.current.add(payload.url);
        chapterTimestampsRef.current = payload.timestamps;
        setChapterTimestamps(payload.timestamps);
        await startAudioSrc(payload.url, surahKey, resumeAtSec);
      } catch {
        if (playRequestIdRef.current !== reqId) return;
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
    async (ayah: AyahItem, surah: SurahSummary, reciter: Reciter) => {
      if (!reciter.supportsAyahAudio) {
        void playFullSurahWithReciter(surah, reciter);
        return;
      }
      const reqId = ++playRequestIdRef.current;
      fallbackTriedRef.current = new Set();
      ayahFallbackUrlRef.current = null;
      setAyahRepeatRange((prev) =>
        prev && prev.surahNumber !== surah.number ? null : prev
      );
      setPlayingSurah(surah);
      setActiveAyahNumber(ayah.numberInSurah);
      activeAyahNumberRef.current = ayah.numberInSurah;
      setActiveWordRange(null);
      activeWordRangeRef.current = null;
      setAudioMode('ayah');
      audioModeRef.current = 'ayah';
      setChapterTimestamps([]);
      chapterTimestampsRef.current = [];
      setAudioLoading(true);
      setPlayerVisible(true);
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
      const fallbackUrl = getAyahAudioUrl(reciter, ayah.number);
      let chosenUrl = fallbackUrl;

      if (getVerifiedAyahRecitationId(reciter) !== null) {
        const timingsMap = await fetchAyahAudioTimingsForSurah(reciter, surah.number);
        if (playRequestIdRef.current !== reqId) return;
        if (timingsMap) {
          ayahTimingsMapRef.current = timingsMap;
          setAyahTimingsMap(timingsMap);
          const entry = timingsMap[ayah.numberInSurah];
          if (entry?.audioUrl) {
            chosenUrl = entry.audioUrl;
            ayahFallbackUrlRef.current = chosenUrl !== fallbackUrl ? fallbackUrl : null;
          }
        } else {
          ayahTimingsMapRef.current = {};
          setAyahTimingsMap({});
        }
      } else {
        ayahTimingsMapRef.current = {};
        setAyahTimingsMap({});
      }

      if (playRequestIdRef.current !== reqId) return;
      await startAudioSrc(chosenUrl, ayahKey);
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

  const handleNextAyah = useCallback(() => {
    const targetSurah = playingSurah ?? selectedSurah;
    if (!targetSurah) return;
    if (audioMode === 'surah') {
      const timestamps = chapterTimestampsRef.current;
      if (timestamps.length > 0 && audioRef.current) {
        const curAyah = activeAyahNumberRef.current ?? 0;
        const nextSeg = timestamps.find((s) => s.verseNumber > curAyah) ?? timestamps[0];
        if (nextSeg && nextSeg.verseNumber > curAyah) {
          const nextSec = Math.max(0, nextSeg.timestampFrom / 1000);
          audioRef.current.currentTime = nextSec;
          setCurrentTime(nextSec);
          syncHighlightFromMs(nextSec * 1000);
          return;
        }
      }
      // At end of Surah in Surah mode: transition to next Surah
      const nextSurah = surahs.find(
        (s) => s.number > targetSurah.number && isSurahAvailableForReciter(activeReciter, s.number)
      );
      if (nextSurah) {
        setSelectedSurah(nextSurah);
        void playFullSurahWithReciter(nextSurah, activeReciter);
      }
      return;
    }

    const cur = activeAyahNumber ?? 1;
    if (cur < targetSurah.numberOfAyahs) {
      void resolveSurahAyahs(targetSurah.number)
        .then((list) => {
          const nextAyah = list.find((a) => a.numberInSurah === cur + 1);
          if (nextAyah) void playAyahWithReciter(nextAyah, targetSurah, activeReciter);
        })
        .catch(() => {});
      return;
    }
    const nextSurah = surahs.find(
      (s) => s.number > targetSurah.number && isSurahAvailableForReciter(activeReciter, s.number)
    );
    if (nextSurah) {
      setSelectedSurah(nextSurah);
      void resolveSurahAyahs(nextSurah.number)
        .then((list) => {
          if (list[0]) void playAyahWithReciter(list[0], nextSurah, activeReciter);
        })
        .catch(() => void playFullSurahWithReciter(nextSurah, activeReciter));
    }
  }, [
    playingSurah,
    selectedSurah,
    audioMode,
    surahs,
    activeReciter,
    activeAyahNumber,
    resolveSurahAyahs,
    playAyahWithReciter,
    playFullSurahWithReciter,
    syncHighlightFromMs,
  ]);

  const handlePrevAyah = useCallback(() => {
    const targetSurah = playingSurah ?? selectedSurah;
    if (!targetSurah) return;
    if (audioMode === 'surah') {
      const timestamps = chapterTimestampsRef.current;
      if (timestamps.length > 0 && audioRef.current) {
        const curAyah = activeAyahNumberRef.current ?? 1;
        const prevSeg = [...timestamps].reverse().find((s) => s.verseNumber < curAyah);
        if (prevSeg) {
          const prevSec = Math.max(0, prevSeg.timestampFrom / 1000);
          audioRef.current.currentTime = prevSec;
          setCurrentTime(prevSec);
          syncHighlightFromMs(prevSec * 1000);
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
      return;
    }

    const cur = activeAyahNumber ?? 1;
    if (cur > 1) {
      void resolveSurahAyahs(targetSurah.number)
        .then((list) => {
          const prevAyah = list.find((a) => a.numberInSurah === cur - 1);
          if (prevAyah) void playAyahWithReciter(prevAyah, targetSurah, activeReciter);
        })
        .catch(() => {});
      return;
    }
    const prevCandidates = surahs.filter(
      (s) => s.number < targetSurah.number && isSurahAvailableForReciter(activeReciter, s.number)
    );
    const prevSurah = prevCandidates[prevCandidates.length - 1];
    if (prevSurah) {
      setSelectedSurah(prevSurah);
      void resolveSurahAyahs(prevSurah.number)
        .then((list) => {
          if (list[0]) void playAyahWithReciter(list[0], prevSurah, activeReciter);
        })
        .catch(() => void playFullSurahWithReciter(prevSurah, activeReciter));
    }
  }, [
    playingSurah,
    selectedSurah,
    audioMode,
    surahs,
    activeReciter,
    activeAyahNumber,
    resolveSurahAyahs,
    playAyahWithReciter,
    playFullSurahWithReciter,
    syncHighlightFromMs,
  ]);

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
    if (audioMode === 'ayah' && activeAyahNumber !== null) {
      if (selectedSurah?.number === targetSurah.number && ayahs.length > 0) {
        const nextIdx = ayahs.findIndex((a) => a.numberInSurah === activeAyahNumber) + 1;
        if (nextIdx > 0 && nextIdx < ayahs.length) {
          void playAyahWithReciter(ayahs[nextIdx], targetSurah, activeReciter);
          return;
        }
      } else if (activeAyahNumber < targetSurah.numberOfAyahs) {
        void resolveSurahAyahs(targetSurah.number)
          .then((list) => {
            const nextAyah = list.find((a) => a.numberInSurah === activeAyahNumber + 1);
            if (nextAyah) void playAyahWithReciter(nextAyah, targetSurah, activeReciter);
          })
          .catch(() => {});
        return;
      }
    }
    // Skip unavailable Surahs for partial-collection reciters (e.g. Hazza Al-Balushi)
    setAyahRepeatRange(null);
    const nextSurah = surahs.find(
      (s) => s.number > targetSurah.number && isSurahAvailableForReciter(activeReciter, s.number)
    );
    if (nextSurah) {
      setSelectedSurah(nextSurah);
      if (audioMode === 'ayah' && activeReciter.supportsAyahAudio) {
        void resolveSurahAyahs(nextSurah.number)
          .then((list) => {
            if (list[0]) void playAyahWithReciter(list[0], nextSurah, activeReciter);
          })
          .catch(() => void playFullSurahWithReciter(nextSurah, activeReciter));
      } else {
        void playFullSurahWithReciter(nextSurah, activeReciter);
      }
    } else if (repeatMode === 'playlist' || repeatMode === 'surah') {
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
    resolveSurahAyahs,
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
    if (audioMode === 'ayah' && activeAyahNumber !== null) {
      if (selectedSurah?.number === targetSurah.number && ayahs.length > 0) {
        const prevIdx = ayahs.findIndex((a) => a.numberInSurah === activeAyahNumber) - 1;
        if (prevIdx >= 0) {
          void playAyahWithReciter(ayahs[prevIdx], targetSurah, activeReciter);
          return;
        }
      } else if (activeAyahNumber > 1) {
        void resolveSurahAyahs(targetSurah.number)
          .then((list) => {
            const prevAyah = list.find((a) => a.numberInSurah === activeAyahNumber - 1);
            if (prevAyah) void playAyahWithReciter(prevAyah, targetSurah, activeReciter);
          })
          .catch(() => {});
        return;
      }
    }
    setAyahRepeatRange(null);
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
    resolveSurahAyahs,
    playAyahWithReciter,
    playFullSurahWithReciter,
  ]);

  const handleSelectReciterFromReader = useCallback(
    (nextReciter: Reciter) => {
      if (activeSlot === 'primary') setPrimaryReciter(nextReciter);
      else setSecondaryReciter(nextReciter);

      const targetSurah = playingSurah ?? selectedSurah;
      if (!targetSurah) return;

      if (audioMode === 'ayah' && nextReciter.supportsAyahAudio) {
        const curNum = activeAyahNumber ?? 1;
        void resolveSurahAyahs(targetSurah.number)
          .then((list) => {
            const ayah = list.find((a) => a.numberInSurah === curNum) ?? list[0];
            if (ayah) void playAyahWithReciter(ayah, targetSurah, nextReciter);
          })
          .catch(() => void playFullSurahWithReciter(targetSurah, nextReciter));
      } else {
        void playFullSurahWithReciter(targetSurah, nextReciter);
      }
    },
    [
      activeSlot,
      playingSurah,
      selectedSurah,
      audioMode,
      activeAyahNumber,
      resolveSurahAyahs,
      playAyahWithReciter,
      playFullSurahWithReciter,
    ]
  );

  const handleSwitchSlot = useCallback(
    (slot: 'primary' | 'secondary') => {
      setActiveSlot(slot);
      const nextReciter = slot === 'primary' ? primaryReciter : secondaryReciter;
      const targetSurah = playingSurah ?? selectedSurah;
      if (!targetSurah) return;
      if (audioMode === 'ayah' && activeAyahNumber !== null) {
        if (selectedSurah?.number === targetSurah.number && ayahs.length > 0) {
          const ayah = ayahs.find((a) => a.numberInSurah === activeAyahNumber);
          if (ayah) {
            playAyahWithReciter(ayah, targetSurah, nextReciter);
            return;
          }
        } else {
          void resolveSurahAyahs(targetSurah.number)
            .then((list) => {
              const ayah = list.find((a) => a.numberInSurah === activeAyahNumber);
              if (ayah) playAyahWithReciter(ayah, targetSurah, nextReciter);
              else void playFullSurahWithReciter(targetSurah, nextReciter);
            })
            .catch(() => void playFullSurahWithReciter(targetSurah, nextReciter));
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
      resolveSurahAyahs,
      playAyahWithReciter,
      playFullSurahWithReciter,
    ]
  );

  const openSurahInReader = useCallback(
    (surah: SurahSummary, ayahNumber?: number, openTafsir = false) => {
      setSelectedSurah(surah);
      setQuranViewMode('reader');
      setSecondaryPage(null);
      setTab('quran');
      setLastReadHistory(
        recordLastRead({
          surahNumber: surah.number,
          surahName: surah.englishName,
          ayahNumber: ayahNumber ?? 1,
        })
      );
      if (ayahNumber) {
        setJumpToAyah({
          surahNumber: surah.number,
          ayahNumber,
          openTafsir,
          nonce: Date.now(),
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const handleToggleBookmark = (surah: SurahSummary, ayah: AyahItem) => {
    const id = `${surah.number}:${ayah.numberInSurah}`;
    const entry: FolderBookmark = {
      id,
      folderId: DEFAULT_FAVOURITES_FOLDER.id,
      surahNumber: surah.number,
      surahName: surah.englishName,
      ayahNumber: ayah.numberInSurah,
      arabicSnippet: ayah.arabic,
      translationSnippet: uiLang === 'bn' ? ayah.bangla : ayah.english,
      savedAt: new Date().toISOString(),
    };
    setBookmarks((prev) =>
      prev.some((b) => b.id === id) ? prev.filter((b) => b.id !== id) : [entry, ...prev]
    );
    setFolderBookmarks((prev) =>
      prev.some((b) => b.id === id) ? prev.filter((b) => b.id !== id) : [entry, ...prev]
    );
  };

  const handleTogglePin = (surah: SurahSummary, ayah: AyahItem) => {
    const id = `${surah.number}:${ayah.numberInSurah}`;
    setPins((prev) =>
      prev.some((p) => p.id === id)
        ? prev.filter((p) => p.id !== id)
        : [
            {
              id,
              surahNumber: surah.number,
              surahName: surah.englishName,
              ayahNumber: ayah.numberInSurah,
              arabicSnippet: ayah.arabic,
              translationSnippet: uiLang === 'bn' ? ayah.bangla : ayah.english,
              pinnedAt: new Date().toISOString(),
            },
            ...prev,
          ]
    );
  };

  const handleRefreshCollections = () => {
    const nextFolders = loadFolders();
    const nextBm = loadFolderBookmarks();
    setFolders(nextFolders);
    setFolderBookmarks(nextBm);
    setBookmarks(nextBm);
    setPins(loadPins());
    setNotes(loadNotes());
    setQuickAccessSurahs(loadQuickAccessSurahs());
    setMemoPlans(loadMemorizationPlans());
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
          target.isContentEditable ||
          target.closest('[role="dialog"]'))
      ) {
        return;
      }
      if (!playerVisible) return;
      const isInteractiveEl =
        !!target &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.tagName === 'SUMMARY' ||
          target.getAttribute('role') === 'button' ||
          target.getAttribute('role') === 'tab' ||
          target.getAttribute('role') === 'slider');
      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (isInteractiveEl) return;
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (isInteractiveEl) return;
        const el = audioRef.current;
        if (el && Number.isFinite(el.duration)) {
          const next = Math.min(el.duration, el.currentTime + 10);
          el.currentTime = next;
          setCurrentTime(next);
        }
      } else if (e.key === 'ArrowLeft' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (isInteractiveEl) return;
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
        const timingsMap =
          getVerifiedAyahRecitationId(activeReciter) !== null
            ? await fetchAyahAudioTimingsForSurah(activeReciter, selectedSurah.number).catch(() => null)
            : null;
        let totalBytes = 0;
        for (let i = 0; i < ayahs.length; i++) {
          const ayah = ayahs[i];
          const url = timingsMap?.[ayah.numberInSurah]?.audioUrl ?? getAyahAudioUrl(activeReciter, ayah.number);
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
    { id: 'home', labelBn: 'হোম', labelEn: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'quran', labelBn: 'কুরআন', labelEn: 'Quran', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'reciters', labelBn: 'কারীগণ', labelEn: 'Reciters', icon: <Headphones className="w-4 h-4" /> },
    { id: 'subjects', labelBn: 'বিষয়', labelEn: 'Subjects', icon: <BookText className="w-4 h-4" /> },
    { id: 'collections', labelBn: 'কালেকশন', labelEn: 'Saved', icon: <Bookmark className="w-4 h-4" /> },
    { id: 'memorization', labelBn: 'মুখস্থ', labelEn: 'Hifz', icon: <Lightbulb className="w-4 h-4" /> },
    { id: 'hadith', labelBn: 'হাদীস', labelEn: 'Hadith', icon: <ScrollText className="w-4 h-4" /> },
    { id: 'library', labelBn: 'লাইব্রেরি', labelEn: 'Library', icon: <Library className="w-4 h-4" /> },
    { id: 'lifestyle', labelBn: 'লাইফস্টাইল', labelEn: 'Lifestyle', icon: <MoonStar className="w-4 h-4" /> },
  ];

  const isEmeraldTheme = theme === 'emerald';
  const hideMobileChromeHeader =
    secondaryPage !== null ||
    tab === 'home' ||
    tab === 'quran';

  const pinnedKeysSet = new Set(pins.map((p) => `${p.surahNumber}:${p.ayahNumber}`));

  return (
    <div
      className={`min-h-screen transition-colors bg-[var(--nq-bg)] text-[var(--nq-text)] ${
        playerVisible ? 'pb-52 md:pb-24 lg:pb-28' : 'pb-24 md:pb-10'
      }`}
    >
      {showSplash && (
        <AppSplashScreen
          uiLang={uiLang}
          isDataReady={bootReady}
          onFinished={() => setShowSplash(false)}
        />
      )}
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
        onPlay={(e) => {
          syncHighlightFromMs(e.currentTarget.currentTime * 1000);
        }}
        onSeeked={(e) => {
          const t = e.currentTarget.currentTime;
          setCurrentTime(t);
          syncHighlightFromMs(t * 1000);
        }}
        onRateChange={(e) => {
          syncHighlightFromMs(e.currentTarget.currentTime * 1000);
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          const t = el.currentTime;
          setCurrentTime(t);
          syncHighlightFromMs(t * 1000);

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
            syncHighlightFromMs(resumeAt * 1000);
          }
        }}
        onEnded={() => {
          // A-B ayah repeat range handling (works even if reader switched to another Surah)
          if (audioMode === 'ayah') {
            const transition = resolveAyahLoopOnEnded(
              ayahRepeatRange,
              playingSurah?.number,
              activeAyahNumber
            );
            if (transition.action === 'playAyah' && playingSurah) {
              setAyahRepeatRange(transition.nextRange);
              void resolveSurahAyahs(playingSurah.number)
                .then((list) => {
                  const targetAyah = list.find(
                    (a) => a.numberInSurah === transition.targetAyah
                  );
                  if (targetAyah) {
                    void playAyahWithReciter(targetAyah, playingSurah, activeReciter);
                  } else {
                    setAyahRepeatRange(null);
                    setIsPlaying(false);
                  }
                })
                .catch(() => {
                  setAyahRepeatRange(null);
                  setIsPlaying(false);
                });
              return;
            }
            if (transition.action === 'stop') {
              setAyahRepeatRange(null);
              setIsPlaying(false);
              return;
            }
          }

          if (repeatMode === 'ayah') {
            const el = audioRef.current;
            if (audioMode === 'surah' && activeAyahNumberRef.current != null && chapterTimestampsRef.current.length > 0) {
              const seg = chapterTimestampsRef.current.find((s) => s.verseNumber === activeAyahNumberRef.current);
              if (el && seg) {
                const startSec = Math.max(0, seg.timestampFrom / 1000);
                el.currentTime = startSec;
                setCurrentTime(startSec);
                syncHighlightFromMs(startSec * 1000);
                el.play().catch(() => {});
                return;
              }
            }
            if (el) {
              el.currentTime = 0;
              setCurrentTime(0);
              syncHighlightFromMs(0);
              el.play().catch(() => {});
            }
            return;
          }

          if (repeatMode === 'surah') {
            if (audioMode === 'ayah' && playingSurah) {
              const cur = activeAyahNumber ?? 1;
              void resolveSurahAyahs(playingSurah.number)
                .then((list) => {
                  const nextAyah =
                    cur < playingSurah.numberOfAyahs
                      ? list.find((a) => a.numberInSurah === cur + 1)
                      : list[0];
                  if (nextAyah) {
                    void playAyahWithReciter(nextAyah, playingSurah, activeReciter);
                  }
                })
                .catch(() => setIsPlaying(false));
              return;
            }
            const el = audioRef.current;
            if (el) {
              el.currentTime = 0;
              setCurrentTime(0);
              syncHighlightFromMs(0);
              el.play().catch(() => {});
            }
            return;
          }

          handleNext();
        }}
        onError={() => {
          // If matched ayah URL failed, fall back cleanly to islamic.network and disable stale word timings for that clip
          if (audioMode === 'ayah' && ayahFallbackUrlRef.current && !playingFromOffline) {
            const fallbackUrl = ayahFallbackUrlRef.current;
            ayahFallbackUrlRef.current = null;
            ayahTimingsMapRef.current = {};
            setAyahTimingsMap({});
            setActiveWordRange(null);
            activeWordRangeRef.current = null;
            void startAudioSrc(fallbackUrl);
            return;
          }
          // Single guarded fallback URL retry for full-Surah streams
          const targetSurah = playingSurah ?? selectedSurah;
          if (audioMode === 'surah' && targetSurah && !playingFromOffline) {
            const fallbacks = getSurahFallbackAudioUrls(activeReciter, targetSurah.number);
            const nextUrl = fallbacks.find((u) => !fallbackTriedRef.current.has(u));
            if (nextUrl) {
              fallbackTriedRef.current.add(nextUrl);
              ayahTimingsMapRef.current = {};
              chapterTimestampsRef.current = [];
              setChapterTimestamps([]);
              setActiveWordRange(null);
              activeWordRangeRef.current = null;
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

      {/* Slide-in Warm Parchment Side Menu Drawer */}
      <SideMenuDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        uiLang={uiLang}
        onChangeLang={setUiLang}
        theme={theme}
        onOpenTab={(nextTab) => {
          setSecondaryPage(null);
          setTab(nextTab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenPage={(page) => {
          if (page === 'noorani') setMushafMode('noorani');
          else if (page === 'hafezi') setMushafMode('hafezi');
          else if (page === 'downloads') setDownloadSubView('main');
          setSecondaryPage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenShareQr={() => setShareQrOpen(true)}
        onOpenInfoPage={(id) => setActiveInfoPage(id)}
      />

      {/* Sticky Top Header: Warm Parchment (default) / Espresso Dark / Emerald */}
      <header
        className={`sticky top-0 z-30 pt-[env(safe-area-inset-top)] backdrop-blur-md border-b shadow-xs ${
          isEmeraldTheme
            ? 'bg-[#052e24]/95 text-[#f5f2ea] border-[#d6b36a]/25'
            : 'bg-[var(--nq-bg)]/95 text-[var(--nq-text)] border-[var(--nq-border)]'
        } ${hideMobileChromeHeader ? 'hidden md:block' : ''}`}
      >
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-5 lg:px-6 xl:px-8 h-14 md:h-16 flex items-center justify-between gap-1.5 sm:gap-3 lg:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            {/* Hamburger button for Mobile & Tablet */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={uiLang === 'bn' ? 'মেনু খুলুন' : 'Open menu'}
              className={`lg:hidden w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 ${
                isEmeraldTheme
                  ? 'bg-white/5 hover:bg-white/10 border-white/10 text-[#f0d99a]'
                  : 'bg-[var(--nq-sand)]/70 hover:bg-[var(--nq-sand)] border-[var(--nq-border)] text-[var(--nq-brand)]'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSecondaryPage(null);
                setTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-2 sm:gap-2.5 min-w-0 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nq-brand)]/50"
            >
              <img
                src="/noorul-logo-round.png"
                alt="Noorul Quran"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full shadow-xs border border-[var(--nq-border)] object-contain shrink-0"
              />
              <div className="text-left min-w-0">
                <p
                  className={`font-bold text-[14px] sm:text-base leading-tight whitespace-nowrap font-bengali ${
                    isEmeraldTheme ? 'text-[#f0d99a]' : 'text-[var(--nq-text)]'
                  }`}
                >
                  {uiLang === 'bn' ? 'নূরুল কুরআন' : 'Noorul Quran'}
                </p>
                <p
                  className={`text-[10.5px] whitespace-nowrap hidden xl:block ${
                    isEmeraldTheme ? 'text-[#a8b3aa]' : 'text-[var(--nq-muted)]'
                  }`}
                >
                  {uiLang === 'bn'
                    ? 'কুরআন · হাদীস · লাইব্রেরি · ২৯ তাফসীর'
                    : 'Quran · Hadith · Library · 29 Tafsirs'}
                </p>
              </div>
            </button>
          </div>

          {/* Desktop & 1024px Landscape Tablet Navigation */}
          <nav
            aria-label={uiLang === 'bn' ? 'প্রধান নেভিগেশন' : 'Primary navigation'}
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 h-full relative"
          >
            {navItems.map((item) => {
              const isActive =
                !secondaryPage &&
                (tab === item.id || (item.id === 'collections' && tab === 'bookmarks'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSecondaryPage(null);
                    setTab(item.id);
                    setHelpMenuOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center gap-1.5 px-2 xl:px-2.5 text-xs xl:text-[13px] font-semibold ${
                    uiLang === 'bn' ? 'font-bengali' : 'font-sans'
                  } transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
                    isEmeraldTheme ? 'focus-visible:ring-[#f0d99a]' : 'focus-visible:ring-[var(--nq-brand)]'
                  } ${
                    isActive
                      ? isEmeraldTheme
                        ? 'text-[#f0d99a]'
                        : 'text-[var(--nq-brand)] font-bold'
                      : isEmeraldTheme
                      ? 'text-[#f5f2ea]/80 hover:text-[#f5f2ea]'
                      : 'text-[var(--nq-muted)] hover:text-[var(--nq-text)]'
                  }`}
                >
                  <span>{uiLang === 'bn' ? item.labelBn : item.labelEn}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-0 inset-x-2 h-[2.5px] rounded-t-full ${
                        isEmeraldTheme ? 'bg-[#d6b36a]' : 'bg-[var(--nq-brand)]'
                      }`}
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
                className={`h-full inline-flex items-center gap-1 px-2.5 xl:px-3 text-xs xl:text-[13px] font-semibold font-bengali transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  helpMenuOpen
                    ? isEmeraldTheme
                      ? 'text-[#f0d99a]'
                      : 'text-[var(--nq-brand)]'
                    : isEmeraldTheme
                    ? 'text-[#f5f2ea]/80 hover:text-[#f5f2ea]'
                    : 'text-[var(--nq-muted)] hover:text-[var(--nq-text)]'
                }`}
              >
                <HelpCircle className="hidden xl:block w-4 h-4 text-[var(--nq-brand)]" />
                <span>{uiLang === 'bn' ? 'সহায়তা' : 'Help'}</span>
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
              className={`w-10 h-10 sm:w-auto sm:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                isEmeraldTheme
                  ? 'bg-white/8 hover:bg-white/15 border-[#d6b36a]/30 text-[#f5f2ea]'
                  : 'bg-[var(--nq-sand)]/70 hover:bg-[var(--nq-sand)] border-[var(--nq-border)] text-[var(--nq-brand)]'
              }`}
            >
              <HardDrive className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline font-bengali">
                {uiLang === 'bn' ? 'অফলাইন' : 'Offline'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLang}
              aria-label={uiLang === 'bn' ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
              className={`inline-flex items-center gap-1 min-h-[40px] px-2 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isEmeraldTheme
                  ? 'bg-white/8 hover:bg-white/15 border-[#d6b36a]/30 text-[#f5f2ea]'
                  : 'bg-[var(--nq-sand)]/70 hover:bg-[var(--nq-sand)] border-[var(--nq-border)] text-[var(--nq-brand)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5 shrink-0" />
              <span>{uiLang === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : t === 'dark' ? 'emerald' : 'light'))}
              aria-label={uiLang === 'bn' ? 'থিম পরিবর্তন করুন' : 'Cycle theme'}
              title={
                uiLang === 'bn'
                  ? theme === 'light'
                    ? 'থিম: পার্চমেন্ট লাইট (পরিবর্তনে ক্লিক করুন)'
                    : theme === 'dark'
                    ? 'থিম: এস্প্রেসো ডার্ক (পরিবর্তনে ক্লিক করুন)'
                    : 'থিম: এমেরাল্ড ক্লাসিক (পরিবর্তনে ক্লিক করুন)'
                  : theme === 'light'
                  ? 'Theme: Parchment Light (click to cycle)'
                  : theme === 'dark'
                  ? 'Theme: Espresso Dark (click to cycle)'
                  : 'Theme: Emerald Classic (click to cycle)'
              }
              className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                isEmeraldTheme
                  ? 'bg-white/8 hover:bg-white/15 border-white/15 text-[#f0d99a]'
                  : 'bg-[var(--nq-sand)]/70 hover:bg-[var(--nq-sand)] border-[var(--nq-border)] text-[var(--nq-brand)]'
              }`}
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Dedicated Tablet Portrait Navigation Strip (768px–1023px) */}
        <nav
          aria-label={uiLang === 'bn' ? 'ট্যাবলেট নেভিগেশন' : 'Tablet navigation'}
          className={`hidden md:flex lg:hidden items-stretch justify-around border-t px-2 overflow-x-auto no-scrollbar ${
            isEmeraldTheme
              ? 'border-white/10 bg-[#052e24]'
              : 'border-[var(--nq-border)] bg-[var(--nq-bg)]'
          }`}
        >
          {navItems.map((item) => {
            const isActive =
              !secondaryPage &&
              (tab === item.id || (item.id === 'collections' && tab === 'bookmarks'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSecondaryPage(null);
                  setTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex-1 min-h-[44px] px-2 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold font-bengali whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? isEmeraldTheme
                      ? 'text-[#f0d99a]'
                      : 'text-[var(--nq-brand)] font-bold'
                    : isEmeraldTheme
                    ? 'text-[#f5f2ea]/78 hover:text-[#f5f2ea]'
                    : 'text-[var(--nq-muted)] hover:text-[var(--nq-text)]'
                }`}
              >
                <span>{uiLang === 'bn' ? item.labelBn : item.labelEn}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 inset-x-3 h-[2.5px] rounded-t-full ${
                      isEmeraldTheme ? 'bg-[#d6b36a]' : 'bg-[var(--nq-brand)]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Premium Islamic Architectural Calligraphy Hero (Desktop only inside reader) */}
      {!secondaryPage && tab === 'quran' && quranViewMode === 'reader' && (
        <div className="hidden lg:block">
          <IslamicCalligraphyHero
            uiLang={uiLang}
            surahs={surahs}
            selectedSurah={selectedSurah}
            activeReciter={activeReciter}
            heroSearch={heroSearch}
            onChangeHeroSearch={setHeroSearch}
            onSelectSurahFromSearch={(s, ayah) => {
              openSurahInReader(s, ayah);
              setHeroSearch('');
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
              setTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}

      {/* Main Content */}
      <main
        id="noorul-main-content"
        className={`max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 xl:px-8 ${
          !secondaryPage && (tab === 'home' || tab === 'subjects')
            ? 'pt-2 sm:pt-4 lg:pt-6 pb-8'
            : 'py-4 sm:py-6 lg:py-8'
        }`}
      >
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="min-h-[40vh] flex flex-col items-center justify-center gap-3 text-[var(--nq-muted)] font-bengali text-sm"
            >
              <span className="w-8 h-8 rounded-full border-2 border-[var(--nq-border)] border-t-[var(--nq-brand)] animate-spin" />
              <span>{uiLang === 'bn' ? 'লোড হচ্ছে…' : 'Loading…'}</span>
            </div>
          }
        >
        {secondaryPage === 'settings' && (
          <SettingsView
            uiLang={uiLang}
            onChangeLang={setUiLang}
            theme={theme}
            onChangeTheme={setTheme}
            readingPrefs={readingPrefs}
            onChangeReadingPrefs={setReadingPrefs}
            appSettings={appSettings}
            onChangeAppSettings={setAppSettings}
            primaryReciter={primaryReciter}
            onOpenQariPicker={() => {
              setDownloadSubView('qari');
              setSecondaryPage('downloads');
            }}
            onOpenTajweedGuide={() => {
              setSecondaryPage('tajweed-guide');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {(secondaryPage === 'downloads' || secondaryPage === 'qari-picker') && (
          <DownloadManagerView
            uiLang={uiLang}
            offlineAudioCount={offlineItems.length}
            primaryReciter={primaryReciter}
            onSelectReciter={(r) => {
              setPrimaryReciter(r);
              setActiveSlot('primary');
            }}
            onOpenOfflineCenter={(t) => openOfflineCenter(t)}
            appSettings={appSettings}
            onChangeAppSettings={setAppSettings}
            selectedTranslationIds={selectedTranslationIds}
            onChangeSelectedTranslationIds={setSelectedTranslationIds}
            initialSubView={secondaryPage === 'qari-picker' ? 'qari' : downloadSubView}
            onOpenMushaf={(mode) => {
              setMushafMode(mode);
              setSecondaryPage(mode === 'noorani' ? 'noorani' : 'hafezi');
            }}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {(secondaryPage === 'noorani' || secondaryPage === 'hafezi') && (
          <MushafView
            uiLang={uiLang}
            initialMode={mushafMode}
            surahs={surahs}
            onOpenSurahAyah={(s, ayah) => openSurahInReader(s, ayah)}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'tajweed-guide' && (
          <TajweedGuideView
            uiLang={uiLang}
            theme={theme}
            surahs={surahs}
            onOpenSurahAyah={(s, ayah) => openSurahInReader(s, ayah)}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'quranic-duas' && (
          <QuranicDuasView
            uiLang={uiLang}
            surahs={surahs}
            onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
            onOpenHisnulDuas={() => {
              setSecondaryPage(null);
              setLifestyleModule({ id: 'dua-adhkar', nonce: Date.now() });
              setTab('lifestyle');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'daily-ayah' && (
          <DailyAyahView
            uiLang={uiLang}
            surahs={surahs}
            onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'last-read' && (
          <LastReadView
            uiLang={uiLang}
            surahs={surahs}
            history={lastReadHistory}
            onClearHistory={() => {
              clearLastReadHistory();
              setLastReadHistory([]);
            }}
            onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'quran-info' && (
          <QuranInfoView
            uiLang={uiLang}
            surahs={surahs}
            onOpenSurah={(s) => openSurahInReader(s)}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'shaan-e-nuzul' && (
          <ShaanENuzulView
            uiLang={uiLang}
            surahs={surahs}
            onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'mosque-finder' && (
          <MosqueFinderView uiLang={uiLang} onBack={() => setSecondaryPage(null)} />
        )}

        {secondaryPage === 'support' && (
          <SupportView
            uiLang={uiLang}
            onOpenShareQr={() => setShareQrOpen(true)}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'projects' && (
          <ProjectsView
            uiLang={uiLang}
            onOpenTab={(nextTab) => {
              setSecondaryPage(null);
              setTab(nextTab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPage={(page) => {
              if (page === 'noorani') setMushafMode('noorani');
              else if (page === 'hafezi') setMushafMode('hafezi');
              setSecondaryPage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'bug-report' && (
          <BugReportView uiLang={uiLang} onBack={() => setSecondaryPage(null)} />
        )}

        {secondaryPage === 'acknowledgements' && (
          <AcknowledgementsView uiLang={uiLang} onBack={() => setSecondaryPage(null)} />
        )}

        {secondaryPage === 'contact' && (
          <ContactUsView uiLang={uiLang} onBack={() => setSecondaryPage(null)} />
        )}

        {secondaryPage === 'help-us' && (
          <HelpUsView
            uiLang={uiLang}
            onOpenShareQr={() => setShareQrOpen(true)}
            onOpenPage={(p) => {
              if (p === 'downloads') setDownloadSubView('main');
              setSecondaryPage(p);
            }}
            onBack={() => setSecondaryPage(null)}
          />
        )}

        {secondaryPage === 'privacy' && (
          <PrivacyPolicyView uiLang={uiLang} onBack={() => setSecondaryPage(null)} />
        )}

        {secondaryPage === 'about-app' && (
          <AboutAppView uiLang={uiLang} onBack={() => setSecondaryPage(null)} />
        )}

        {secondaryPage === 'about-tafsir' && (
          <AboutTafsirView uiLang={uiLang} onBack={() => setSecondaryPage(null)} />
        )}

        {!secondaryPage && tab === 'home' && (
          <MobileHomeView
            uiLang={uiLang}
            surahs={surahs}
            lastReadSurah={selectedSurah}
            quickAccessSurahs={quickAccessSurahs}
            onSaveQuickAccess={(nums) => setQuickAccessSurahs(nums)}
            onOpenSurah={(surah, ayahNumber, openTafsir) =>
              openSurahInReader(surah, ayahNumber, openTafsir)
            }
            onOpenJump={() => setJumpSheetOpen(true)}
            onOpenMenu={() => setDrawerOpen(true)}
            onOpenTab={(nextTab) => {
              setTab(nextTab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPage={(page) => {
              if (page === 'noorani') setMushafMode('noorani');
              else if (page === 'hafezi') setMushafMode('hafezi');
              else if (page === 'downloads') setDownloadSubView('main');
              setSecondaryPage(page);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenLifestyleModule={(moduleId, subTab) => {
              setLifestyleModule({ id: moduleId, subTab, nonce: Date.now() });
              setTab('lifestyle');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {!secondaryPage && tab === 'subjects' && (
          <SubjectQuranView
            uiLang={uiLang}
            surahs={surahs}
            onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
          />
        )}

        {!secondaryPage && (tab === 'collections' || tab === 'bookmarks') && (
          <CollectionView
            uiLang={uiLang}
            surahs={surahs}
            folders={folders}
            bookmarks={folderBookmarks}
            pins={pins}
            notes={notes}
            onCreateFolder={(name, color) => {
              const id = `fld_${Date.now()}`;
              setFolders((prev) => [
                ...prev,
                { id, name, color, createdAt: new Date().toISOString() },
              ]);
            }}
            onDeleteFolder={(folderId) => {
              setFolders((prev) => prev.filter((f) => f.id !== folderId));
              setFolderBookmarks((prev) =>
                prev.map((b) =>
                  b.folderId === folderId
                    ? { ...b, folderId: DEFAULT_FAVOURITES_FOLDER.id }
                    : b
                )
              );
            }}
            onRemoveBookmark={(id) => {
              setBookmarks((prev) => prev.filter((b) => b.id !== id));
              setFolderBookmarks((prev) => prev.filter((b) => b.id !== id));
            }}
            onMoveBookmark={(id, nextFolderId) => {
              setFolderBookmarks((prev) =>
                prev.map((b) => (b.id === id ? { ...b, folderId: nextFolderId } : b))
              );
            }}
            onRemovePin={(id) => setPins((prev) => prev.filter((p) => p.id !== id))}
            onSaveNote={(noteInput) => {
              const now = new Date().toISOString();
              if (noteInput.id) {
                setNotes((prev) =>
                  prev.map((n) =>
                    n.id === noteInput.id ? { ...n, ...noteInput, updatedAt: now } : n
                  )
                );
              } else {
                setNotes((prev) => [
                  { ...noteInput, id: `note_${Date.now()}`, updatedAt: now },
                  ...prev,
                ]);
              }
            }}
            onDeleteNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
            onRefreshAll={handleRefreshCollections}
            onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
          />
        )}

        {!secondaryPage && tab === 'memorization' && (
          <MemorizationView
            uiLang={uiLang}
            surahs={surahs}
            plans={memoPlans}
            onCreatePlan={(planInput) => {
              const now = new Date().toISOString();
              setMemoPlans((prev) => [
                {
                  ...planInput,
                  id: `memo_${Date.now()}`,
                  completedAyahKeys: [],
                  createdAt: now,
                  updatedAt: now,
                },
                ...prev,
              ]);
            }}
            onToggleAyahComplete={(planId, ayahKey) => {
              setMemoPlans((prev) =>
                prev.map((p) => {
                  if (p.id !== planId) return p;
                  const exists = p.completedAyahKeys.includes(ayahKey);
                  return {
                    ...p,
                    completedAyahKeys: exists
                      ? p.completedAyahKeys.filter((k) => k !== ayahKey)
                      : [...p.completedAyahKeys, ayahKey],
                    updatedAt: new Date().toISOString(),
                  };
                })
              );
            }}
            onDeletePlan={(planId) =>
              setMemoPlans((prev) => prev.filter((p) => p.id !== planId))
            }
            onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
            onSyncReminder={(enabled, time) =>
              setAppSettings((prev) => ({
                ...prev,
                dailyNotification: enabled,
                dailyNotificationTime: time,
              }))
            }
          />
        )}

        {!secondaryPage && tab === 'quran' && quranViewMode === 'directory' && (
          <SurahDirectoryView
            uiLang={uiLang}
            dark={dark}
            surahs={surahs}
            lastReadSurah={selectedSurah}
            onOpenSurah={(surah, ayah) => openSurahInReader(surah, ayah)}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        )}

        {!secondaryPage && tab === 'quran' && quranViewMode === 'reader' && (
          <QuranReader
            uiLang={uiLang}
            dark={dark}
            surahs={surahs}
            selectedSurah={selectedSurah}
            onSelectSurah={(s) => openSurahInReader(s)}
            ayahs={ayahs}
            loading={loadingSurah}
            error={surahError}
            activeAyahNumber={
              playingSurah?.number === selectedSurah?.number ? activeAyahNumber : null
            }
            activeWordRange={
              playingSurah?.number === selectedSurah?.number ? activeWordRange : null
            }
            isPlaying={isPlaying}
            audioPlayerVisible={playerVisible}
            activeReciter={activeReciter}
            audioMode={audioMode}
            wordSyncSupported={hasReciterWordSyncForMode(activeReciter, audioMode)}
            wordSyncActive={
              playingSurah?.number === selectedSurah?.number &&
              (audioMode === 'surah'
                ? chapterTimestamps.some((t) => t.hasValidWordSync)
                : Boolean(
                    activeAyahNumber != null && ayahTimingsMap[activeAyahNumber]?.hasValidWordSync
                  ))
            }
            onSelectReciter={handleSelectReciterFromReader}
            onPlayAyah={(ayah) => {
              if (!selectedSurah) return;
              if (
                playingSurah?.number === selectedSurah.number &&
                activeAyahNumber === ayah.numberInSurah &&
                audioMode === 'ayah'
              ) {
                handleTogglePlay();
              } else {
                void playAyahWithReciter(ayah, selectedSurah, activeReciter);
              }
            }}
            onPlayFullSurah={() => {
              if (!selectedSurah) return;
              if (
                playingSurah?.number === selectedSurah.number &&
                audioMode === 'surah' &&
                audioRef.current?.src
              ) {
                handleTogglePlay();
              } else {
                void playFullSurahWithReciter(selectedSurah, activeReciter);
              }
            }}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            arabicSize={arabicSize}
            onChangeArabicSize={(size) => {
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
              setTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenJump={() => setJumpSheetOpen(true)}
            onOpenQuickTools={() => setQuickToolsOpen(true)}
            onOpenTajweedGuide={() => {
              setSecondaryPage('tajweed-guide');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            selectedTranslationIds={selectedTranslationIds}
            appSettings={appSettings}
            onChangeAppSettings={setAppSettings}
            pinnedKeys={pinnedKeysSet}
            onTogglePin={handleTogglePin}
            onAddNote={(surah, ayah) =>
              setReaderNoteDraft({
                surah,
                ayah,
                title: `${getSurahBnName(surah.number, surah.englishName)} ${surah.number}:${ayah.numberInSurah}`,
                body: '',
              })
            }
            jumpToAyah={jumpToAyah}
          />
        )}

        {!secondaryPage && tab === 'reciters' && (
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

        {!secondaryPage && tab === 'hadith' && (
          <HadithView
            uiLang={uiLang}
            dark={dark}
            onOpenOfflineCenter={() => openOfflineCenter('hadith')}
          />
        )}

        {!secondaryPage && tab === 'library' && <LibraryView uiLang={uiLang} dark={dark} />}

        {!secondaryPage && tab === 'lifestyle' && (
          <IslamicLifestyleView
            uiLang={uiLang}
            dark={dark}
            initialModule={lifestyleModule?.id}
            initialSubTab={lifestyleModule?.subTab}
            initialModuleNonce={lifestyleModule?.nonce}
          />
        )}
        </Suspense>
      </main>

      {/* Persistent Bottom Dual-Reciter Audio Player */}
      {playerVisible && (
        <AudioPlayerBar
          uiLang={uiLang}
          dark={dark}
          surah={playingSurah ?? selectedSurah}
          surahs={surahs}
          activeAyahNumber={activeAyahNumber}
          totalAyahs={(playingSurah ?? selectedSurah)?.numberOfAyahs || ayahs.length || 0}
          audioMode={audioMode}
          onChangeAudioMode={(mode) => {
            setAudioMode(mode);
            const target = playingSurah ?? selectedSurah;
            if (!target) return;
            if (mode === 'surah') {
              void playFullSurahWithReciter(target, activeReciter);
            } else {
              const targetAyahNum = activeAyahNumber ?? 1;
              void resolveSurahAyahs(target.number)
                .then((list) => {
                  const chosen =
                    list.find((a) => a.numberInSurah === targetAyahNum) ?? list[0];
                  if (chosen) {
                    void playAyahWithReciter(chosen, target, activeReciter);
                  }
                })
                .catch(() => {});
            }
          }}
          primaryReciter={primaryReciter}
          secondaryReciter={secondaryReciter}
          activeSlot={activeSlot}
          onSwitchSlot={handleSwitchSlot}
          onSelectReciter={handleSelectReciterFromReader}
          wordSyncSupported={hasReciterWordSyncForMode(activeReciter, audioMode)}
          wordSyncActive={
            audioMode === 'surah'
              ? chapterTimestamps.some((t) => t.hasValidWordSync)
              : Boolean(
                  activeAyahNumber != null && ayahTimingsMap[activeAyahNumber]?.hasValidWordSync
                )
          }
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
              if (prev === 'none') return 'ayah';
              if (prev === 'ayah') return 'surah';
              if (prev === 'surah') return 'playlist';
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
          onSetAyahRepeatRange={(nextRange) => {
            setAyahRepeatRange(nextRange);
            if (!nextRange) return;
            const targetSurah =
              surahs.find((s) => s.number === nextRange.surahNumber) ??
              playingSurah ??
              selectedSurah;
            if (!targetSurah) return;
            const needsJump =
              audioMode !== 'ayah' ||
              !isPlaying ||
              playingSurah?.number !== targetSurah.number ||
              activeAyahNumber == null ||
              activeAyahNumber < nextRange.startAyah ||
              activeAyahNumber > nextRange.endAyah;
            if (needsJump) {
              void resolveSurahAyahs(targetSurah.number)
                .then((list) => {
                  const startAyah = list.find(
                    (a) => a.numberInSurah === nextRange.startAyah
                  );
                  if (startAyah) {
                    playAyahWithReciter(startAyah, targetSurah, activeReciter);
                  }
                })
                .catch(() => {});
            }
          }}
          onTogglePlay={handleTogglePlay}
          onPrev={handlePrev}
          onNext={handleNext}
          onPrevAyah={handlePrevAyah}
          onNextAyah={handleNextAyah}
          onSeek={(t) => {
            if (audioRef.current) {
              audioRef.current.currentTime = t;
              setCurrentTime(t);
              syncHighlightFromMs(t * 1000);
            }
          }}
          onChangeRate={setPlaybackRate}
          onToggleRepeat={() =>
            setRepeatMode((prev) =>
              prev === 'none' ? 'ayah' : prev === 'ayah' ? 'surah' : 'none'
            )
          }
          onClose={() => setPlayerVisible(false)}
          playingFromOffline={playingFromOffline}
          offlineCount={offlineItems.length}
          onOpenOfflineManager={() => openOfflineCenter('audio')}
        />
      )}

      {offlineManagerOpen && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}

      {/* Reader Floating 5-icon Mobile Toolbar (inside Quran reader when audio player isn't open) */}
      {!secondaryPage && tab === 'quran' && quranViewMode === 'reader' && !playerVisible && (
        <ReaderBottomToolbar
          uiLang={uiLang}
          isPlaying={isPlaying}
          showTranslation={appSettings.showTranslation}
          onOpenJump={() => setJumpSheetOpen(true)}
          onToggleTranslation={() =>
            setAppSettings((prev) => ({ ...prev, showTranslation: !prev.showTranslation }))
          }
          onTogglePlay={() => {
            if (isPlaying || playerVisible) {
              handleTogglePlay();
            } else if (selectedSurah) {
              void playFullSurahWithReciter(selectedSurah, activeReciter);
            }
          }}
          onOpenTafsirCenter={() => openOfflineCenter('tafsir')}
          onOpenQuickTools={() => setQuickToolsOpen(true)}
        />
      )}

      {/* Quick Tools Slide-over Drawer inside Quran Reader */}
      <QuickToolsDrawer
        open={quickToolsOpen}
        onClose={() => setQuickToolsOpen(false)}
        uiLang={uiLang}
        readingPrefs={readingPrefs}
        onChangeReadingPrefs={setReadingPrefs}
        appSettings={appSettings}
        onChangeAppSettings={setAppSettings}
        selectedTranslationIds={selectedTranslationIds}
        onOpenTranslationsManager={() => {
          setQuickToolsOpen(false);
          setDownloadSubView('translations');
          setSecondaryPage('downloads');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenTajweedGuide={() => {
          setQuickToolsOpen(false);
          setSecondaryPage('tajweed-guide');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenFullSettings={() => {
          setQuickToolsOpen(false);
          setSecondaryPage('settings');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Dual-Column Jump to Ayah Sheet */}
      <JumpToAyahSheet
        open={jumpSheetOpen}
        onClose={() => setJumpSheetOpen(false)}
        uiLang={uiLang}
        surahs={surahs}
        initialSurahNumber={selectedSurah?.number ?? 1}
        onJump={(surah, ayahNumber, openTafsir) => openSurahInReader(surah, ayahNumber, openTafsir)}
      />

      {/* Share App QR Code Modal */}
      {shareQrOpen && (
        <Suspense fallback={null}>
          <ShareQrModal
            open={shareQrOpen}
            onClose={() => setShareQrOpen(false)}
            uiLang={uiLang}
          />
        </Suspense>
      )}

      {/* Quick Ayah Note Editor Modal (from Quran Reader) */}
      {readerNoteDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            uiLang === 'bn'
              ? `নোট লিখুন · ${toBnDigits(readerNoteDraft.surah.number)}:${toBnDigits(readerNoteDraft.ayah.numberInSurah)}`
              : `Add Note · ${readerNoteDraft.surah.number}:${readerNoteDraft.ayah.numberInSurah}`
          }
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
        >
          <div
            ref={readerNoteRef}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] p-5 space-y-4 shadow-2xl nq-sheet-up"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali">
                {uiLang === 'bn'
                  ? `নোট লিখুন · ${toBnDigits(readerNoteDraft.surah.number)}:${toBnDigits(readerNoteDraft.ayah.numberInSurah)}`
                  : `Add Note · ${readerNoteDraft.surah.number}:${readerNoteDraft.ayah.numberInSurah}`}
              </h3>
              <button
                type="button"
                onClick={() => setReaderNoteDraft(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-full hover:bg-[var(--nq-sand)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={readerNoteDraft.title}
              onChange={(e) =>
                setReaderNoteDraft((d) => (d ? { ...d, title: e.target.value } : null))
              }
              placeholder={uiLang === 'bn' ? 'শিরোনাম' : 'Title'}
              className="w-full h-11 px-3.5 rounded-xl bg-[var(--nq-sand)]/70 border border-[var(--nq-border)] text-sm font-bengali focus:outline-none focus:border-[var(--nq-brand)]"
            />
            <textarea
              rows={4}
              value={readerNoteDraft.body}
              onChange={(e) =>
                setReaderNoteDraft((d) => (d ? { ...d, body: e.target.value } : null))
              }
              placeholder={uiLang === 'bn' ? 'আপনার চিন্তা বা নোট লিখুন...' : 'Write your reflection or note...'}
              className="w-full p-3.5 rounded-xl bg-[var(--nq-sand)]/70 border border-[var(--nq-border)] text-sm font-bengali focus:outline-none focus:border-[var(--nq-brand)] resize-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!readerNoteDraft.body.trim()) return;
                setNotes((prev) => [
                  {
                    id: `note_${Date.now()}`,
                    surahNumber: readerNoteDraft.surah.number,
                    surahName: readerNoteDraft.surah.englishName,
                    ayahNumber: readerNoteDraft.ayah.numberInSurah,
                    title: readerNoteDraft.title.trim() || `${readerNoteDraft.surah.englishName} ${readerNoteDraft.surah.number}:${readerNoteDraft.ayah.numberInSurah}`,
                    body: readerNoteDraft.body.trim(),
                    updatedAt: new Date().toISOString(),
                  },
                  ...prev,
                ]);
                setReaderNoteDraft(null);
              }}
              className="w-full min-h-[46px] rounded-2xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-sm font-bold font-bengali cursor-pointer"
            >
              {uiLang === 'bn' ? 'নোট সেভ করুন' : 'Save Note'}
            </button>
          </div>
        </div>
      )}

      {/* 5-Tab Warm Parchment Mobile Bottom Navigation (Hidden inside Reader / Secondary pages) */}
      {!secondaryPage && tab !== 'quran' && (
        <MobileBottomNav
          uiLang={uiLang}
          activeTab={tab}
          onSelectTab={(nextTab) => {
            setSecondaryPage(null);
            setTab(nextTab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenMenu={() => setDrawerOpen(true)}
        />
      )}

      {activeInfoPage && (
        <Suspense fallback={null}>
          <InfoModal
            pageId={activeInfoPage}
            uiLang={uiLang}
            dark={dark}
            onSelectPage={(id) => setActiveInfoPage(id)}
            onClose={() => setActiveInfoPage(null)}
          />
        </Suspense>
      )}

      <PrayerAlertMonitor uiLang={uiLang} />
      <DailyReminderMonitor
        uiLang={uiLang}
        appSettings={appSettings}
        surahs={surahs}
        onOpenSurah={(s, ayah) => openSurahInReader(s, ayah)}
      />

      <div className="hidden md:block">
        <Footer
          uiLang={uiLang}
          dark={dark}
          theme={theme}
          onSelectTab={(nextTab) => {
            setSecondaryPage(null);
            setTab(nextTab);
          }}
          onOpenInfoPage={(id) => setActiveInfoPage(id)}
          onToggleLang={toggleLang}
          onToggleDark={() =>
            setTheme((t) => (t === 'light' ? 'dark' : t === 'dark' ? 'emerald' : 'light'))
          }
          onOpenOfflineAudio={() => openOfflineCenter('audio')}
          onOpenTafsirCenter={() => openOfflineCenter('tafsir')}
          onOpenWordByWord={() => {
            setReadingPrefs((prev) => ({ ...prev, wordByWordMode: true }));
            setSecondaryPage(null);
            setTab('quran');
            setQuranViewMode('reader');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenLifestyleModule={(moduleId, subTab) => {
            setSecondaryPage(null);
            setLifestyleModule({ id: moduleId, subTab, nonce: Date.now() });
            setTab('lifestyle');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>
    </div>
  );
}
