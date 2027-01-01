import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Loader2,
  NotebookPen,
  Pause,
  Pin,
  Play,
  RotateCcw,
  Search,
  Settings,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  cleanTranslationSegment,
  getTafhimSurahVerses,
  hasTafhimCommentary,
  loadTafhimDataset,
  loadTafhimPrefs,
  saveTafhimPrefs,
  toBnDigits,
  type TafhimDataset,
  type TafhimNoteStyle,
} from '../lib/tafhimData';
import {
  AR_TAFSIR_SOURCES,
  BN_TAFSIR_SOURCES,
  EN_TAFSIR_SOURCES,
  fetchAyahTafsir,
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
  DEFAULT_READING_PREFS,
  getArabicFontStack,
  getBanglaFontStack,
  getLineHeightValue,
  type ArabicFontOption,
  type BanglaFontOption,
  type LineSpacingOption,
  type ReadingPrefs,
} from '../lib/readingPrefs';
import { fetchSurahWbw, WBW_LANGUAGE_NAMES, type WbwLang, type WbwSurahData } from '../lib/wordByWordApi';
import type { AppSettingsPrefs } from '../lib/quranCollections';
import { getSurahBnMeaning, getSurahBnName } from '../lib/quranMeta';
import { fetchTranslationSurah } from '../lib/quranTranslations';
import { RECITERS } from '../data/reciters';
import { hasReciterWordSyncForMode } from '../lib/wordTimingSync';
import { useDialogA11y } from '../lib/useDialogA11y';
import kaabaBanner from '../assets/images/kaaba_banner_parchment_1798645878787.jpg';
import type { AyahItem, Bookmark as BookmarkType, Reciter, SurahSummary, UiLang } from '../types';
import { AyahTafsirPanel } from './AyahTafsirPanel';
import { QuranAyahCard, type QuranAyahCardActions, type TafhimEntrySlice } from './QuranAyahCard';
import { TafhimArabicText } from './TafhimArabicText';
import { TafhimCommentary } from './TafhimCommentary';
import { TafsirReaderView } from './TafsirReaderView';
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
  activeWordRange?: { ayahNumber: number; startWord: number; endWord: number } | null;
  isPlaying: boolean;
  audioPlayerVisible?: boolean;
  activeReciter?: Reciter;
  audioMode?: 'ayah' | 'surah';
  wordSyncSupported?: boolean;
  wordSyncActive?: boolean;
  onSelectReciter?: (reciter: Reciter) => void;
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
  onOpenOfflineCenter?: () => void;
  onBackToDirectory?: () => void;
  onOpenJump?: () => void;
  onOpenQuickTools?: () => void;
  onOpenTajweedGuide?: () => void;
  selectedTranslationIds?: string[];
  appSettings?: AppSettingsPrefs;
  onChangeAppSettings?: React.Dispatch<React.SetStateAction<AppSettingsPrefs>>;
  pinnedKeys?: Set<string>;
  onTogglePin?: (surah: SurahSummary, ayah: AyahItem) => void;
  onAddNote?: (surah: SurahSummary, ayah: AyahItem) => void;
  jumpToAyah?: { surahNumber: number; ayahNumber: number; openTafsir?: boolean; nonce: number } | null;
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
  activeWordRange = null,
  isPlaying,
  audioPlayerVisible = false,
  activeReciter,
  audioMode = 'ayah',
  wordSyncSupported = false,
  wordSyncActive = false,
  onSelectReciter,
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
  onOpenOfflineCenter,
  onBackToDirectory,
  onOpenJump,
  onOpenQuickTools,
  onOpenTajweedGuide,
  selectedTranslationIds,
  appSettings,
  onChangeAppSettings,
  pinnedKeys,
  onTogglePin,
  onAddNote,
  jumpToAyah,
}: QuranReaderProps) {
  const [surahQuery, setSurahQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'Meccan' | 'Medinan'>('all');
  const [showArabic, setShowArabic] = useState(true);
  const [showBangla, setShowBangla] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showTranslit, setShowTranslit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<number | null>(null);
  const [copyMenuAyah, setCopyMenuAyah] = useState<number | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [mobileSurahOpen, setMobileSurahOpen] = useState(false);
  const [actionMenuAyah, setActionMenuAyah] = useState<AyahItem | null>(null);
  const [fullTafsirState, setFullTafsirState] = useState<{
    ayahNumber: number;
    lang: TafsirLang;
    sourceId?: string;
  } | null>(null);
  const [extraTranslations, setExtraTranslations] = useState<Record<string, Record<number, string>>>({});

  // Offline Tafhimul Quran data for accurate Arabic, Bangla meaning, and inline footnote badges
  const [tafhimData, setTafhimData] = useState<TafhimDataset | null>(null);
  const [noteStyle, setNoteStyle] = useState<TafhimNoteStyle>(
    () => appSettings?.noteStyle ?? loadTafhimPrefs().noteStyle
  );
  const [tajweed, setTajweed] = useState<boolean>(
    () => appSettings?.tajweedColors ?? loadTafhimPrefs().tajweed
  );
  const [activeInlineNote, setActiveInlineNote] = useState<
    Record<
      number,
      { marker: string; clauseText: string; html: string; loading?: boolean; error?: string | null }
    >
  >({});
  const [popupNote, setPopupNote] = useState<{
    marker: string;
    clauseText: string;
    html: string;
    surahName?: string;
    refLabel?: string;
  } | null>(null);

  // Independent Multilingual Tafsir state (all 6 languages open/close independently & simultaneously)
  const [bnTafsirSourceId, setBnTafsirSourceId] = useState<string>(() =>
    loadSelectedTafsirSourceId('bn')
  );
  const [enTafsirSourceId, setEnTafsirSourceId] = useState<string>(() =>
    loadSelectedTafsirSourceId('en')
  );
  const [arTafsirSourceId, setArTafsirSourceId] = useState<string>(() =>
    loadSelectedTafsirSourceId('ar')
  );
  const [idTafsirSourceId, setIdTafsirSourceId] = useState<string>(() =>
    loadSelectedTafsirSourceId('id')
  );
  const [ruTafsirSourceId, setRuTafsirSourceId] = useState<string>(() =>
    loadSelectedTafsirSourceId('ru')
  );
  const [urTafsirSourceId, setUrTafsirSourceId] = useState<string>(() =>
    loadSelectedTafsirSourceId('ur')
  );
  const [activeBnApiTafsir, setActiveBnApiTafsir] = useState<
    Record<number, { loading: boolean; entry?: TafsirEntryResult; error?: string | null }>
  >({});
  const [activeEnTafsir, setActiveEnTafsir] = useState<
    Record<number, { loading: boolean; entry?: TafsirEntryResult; error?: string | null }>
  >({});
  const [activeArTafsir, setActiveArTafsir] = useState<
    Record<number, { loading: boolean; entry?: TafsirEntryResult; error?: string | null }>
  >({});
  const [activeExtraTafsir, setActiveExtraTafsir] = useState<
    Record<string, { loading: boolean; entry?: TafsirEntryResult; error?: string | null }>
  >({});
  const [moreTafsirMenuAyah, setMoreTafsirMenuAyah] = useState<number | null>(null);
  const [reciterMenuOpen, setReciterMenuOpen] = useState(false);

  // Word-by-word interactive learning state
  const activeWbwLang: WbwLang = appSettings?.wbwLang ?? 'bn';
  const [wbwData, setWbwData] = useState<WbwSurahData | null>(null);
  const [wbwLoading, setWbwLoading] = useState(false);
  const [showInlineGloss, setShowInlineGloss] = useState<boolean>(
    () => appSettings?.showInlineGloss ?? false
  );
  const [selectedWordModal, setSelectedWordModal] = useState<{
    ayahNumber: number;
    wordIndex: number;
  } | null>(null);

  // Refs for Audio Follow Along smooth auto-scroll & modal focus trapping
  const ayahRefs = useRef<Record<number, HTMLElement | null>>({});
  const popupNotePanelRef = useRef<HTMLDivElement | null>(null);
  const actionSheetPanelRef = useRef<HTMLDivElement | null>(null);
  const closePopupNote = useCallback(() => setPopupNote(null), []);
  const closeActionSheet = useCallback(() => setActionMenuAyah(null), []);

  useDialogA11y(Boolean(popupNote), popupNotePanelRef, closePopupNote);
  useDialogA11y(Boolean(actionMenuAyah && selectedSurah), actionSheetPanelRef, closeActionSheet);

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
  const buildTafhimEntryForAyah = (
    dataset: TafhimDataset | null,
    surahNumber: number | undefined,
    numberInSurah: number
  ) => {
    if (!dataset || !surahNumber) return null;
    if (surahNumber === 1) {
      if (numberInSurah === 1) {
        return {
          arabic: dataset.bism[0],
          segments: [
            [1, dataset.bism[1], dataset.bism[2] || '*', dataset.bism[3]] as [
              number,
              string,
              string,
              string
            ],
          ],
        };
      }
      const ch1Verses = getTafhimSurahVerses(dataset, 1);
      if (numberInSurah >= 2 && numberInSurah <= 6) {
        const v = ch1Verses.find((x) => x.n === numberInSurah - 1);
        return v ? { arabic: v.t, segments: dataset.expl[String(v.i)] ?? [] } : null;
      }
      if (numberInSurah === 7) {
        const v6 = ch1Verses.find((x) => x.n === 6);
        const v7 = ch1Verses.find((x) => x.n === 7);
        if (!v6 && !v7) return null;
        return {
          arabic: [v6?.t, v7?.t].filter(Boolean).join(' '),
          segments: [
            ...(v6 ? dataset.expl[String(v6.i)] ?? [] : []),
            ...(v7 ? dataset.expl[String(v7.i)] ?? [] : []),
          ],
        };
      }
      return null;
    }

    if (dataset === tafhimData && surahNumber === selectedSurah?.number) {
      const entry = tafhimVersesByNum.get(numberInSurah);
      return entry ? { arabic: entry.arabic, segments: entry.segments } : null;
    }
    const verse = getTafhimSurahVerses(dataset, surahNumber).find((x) => x.n === numberInSurah);
    return verse ? { arabic: verse.t, segments: dataset.expl[String(verse.i)] ?? [] } : null;
  };

  const getTafhimEntryForAyah = (numberInSurah: number) =>
    buildTafhimEntryForAyah(tafhimData, selectedSurah?.number, numberInSurah);

  const tafhimEntryByAyah = useMemo(() => {
    const map = new Map<number, TafhimEntrySlice>();
    if (!tafhimData || !selectedSurah) return map;
    for (const a of ayahs) {
      const entry = buildTafhimEntryForAyah(tafhimData, selectedSurah.number, a.numberInSurah);
      if (entry) map.set(a.numberInSurah, entry);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tafhimData, selectedSurah?.number, ayahs, tafhimVersesByNum]);

  const extraTranslationsByAyah = useMemo(() => {
    const map = new Map<number, Record<string, string>>();
    const keys = Object.keys(extraTranslations);
    if (keys.length === 0) return map;
    for (const a of ayahs) {
      const n = a.numberInSurah;
      const perAyah: Record<string, string> = {};
      let hasAny = false;
      for (const edId of keys) {
        const val = extraTranslations[edId]?.[n];
        if (val) {
          perAyah[edId] = val;
          hasAny = true;
        }
      }
      if (hasAny) map.set(n, perAyah);
    }
    return map;
  }, [extraTranslations, ayahs]);

  const handleFootnoteClick = (
    verseKey: number,
    note: { marker: string; clauseText: string; html: string }
  ) => {
    if (noteStyle === 'popup') {
      setPopupNote({
        ...note,
        surahName: selectedSurah?.englishName,
        refLabel:
          selectedSurah && verseKey > 0
            ? `${selectedSurah.number}:${verseKey}`
            : selectedSurah?.englishName,
      });
      return;
    }
    // Clear any external BN API tafsir panel for this ayah if user clicks an inline Tafhim note
    setActiveBnApiTafsir((prev) => {
      if (!prev[verseKey]) return prev;
      const copy = { ...prev };
      delete copy[verseKey];
      return copy;
    });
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

  const loadExternalTafsir = async (
    lang: TafsirLang,
    sourceId: string,
    ayahNumber: number
  ) => {
    if (!selectedSurah) return;
    const surahNum = selectedSurah.number;
    if (lang === 'id' || lang === 'ru' || lang === 'ur') {
      const k = `${lang}:${ayahNumber}`;
      setActiveExtraTafsir((prev) => ({ ...prev, [k]: { loading: true, error: null } }));
      try {
        const entry = await fetchAyahTafsir(sourceId, surahNum, ayahNumber);
        setActiveExtraTafsir((prev) => {
          if (!prev[k]) return prev;
          return { ...prev, [k]: { loading: false, entry, error: null } };
        });
      } catch (err) {
        setActiveExtraTafsir((prev) => {
          if (!prev[k]) return prev;
          return {
            ...prev,
            [k]: {
              loading: false,
              error: err instanceof Error ? err.message : 'Failed to load tafsir',
            },
          };
        });
      }
      return;
    }
    const setMap =
      lang === 'bn'
        ? setActiveBnApiTafsir
        : lang === 'en'
        ? setActiveEnTafsir
        : setActiveArTafsir;
    setMap((prev) => ({ ...prev, [ayahNumber]: { loading: true, error: null } }));
    try {
      const entry = await fetchAyahTafsir(sourceId, surahNum, ayahNumber);
      setMap((prev) => {
        if (!prev[ayahNumber]) return prev;
        return { ...prev, [ayahNumber]: { loading: false, entry, error: null } };
      });
    } catch (err) {
      setMap((prev) => {
        if (!prev[ayahNumber]) return prev;
        return {
          ...prev,
          [ayahNumber]: {
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load tafsir',
          },
        };
      });
    }
  };

  const applyTafhimNoteFromDataset = (
    dataset: TafhimDataset,
    surahNumber: number,
    ayahNumber: number
  ) => {
    const tv = buildTafhimEntryForAyah(dataset, surahNumber, ayahNumber);
    // Match real commentary content even if marker string is blank (e.g. Surah 20:26 and 20:88)
    const notedSegs = tv ? tv.segments.filter((s) => hasTafhimCommentary(s[3])) : [];
    if (notedSegs.length === 0) {
      setActiveInlineNote((prev) => ({
        ...prev,
        [ayahNumber]: {
          marker: '',
          clauseText: '',
          html: '',
          loading: false,
          error: null,
        },
      }));
      return;
    }
    const combinedHtml = notedSegs
      .map((s) => {
        const m = String(s[2] || '').trim();
        const h = String(s[3] || '').trim();
        return m ? `<h3>টীকা ${m}</h3>${h}` : h;
      })
      .join('');
    setActiveInlineNote((prev) => ({
      ...prev,
      [ayahNumber]: {
        marker: notedSegs.length === 1 ? String(notedSegs[0][2] || '').trim() : '',
        clauseText:
          notedSegs.length === 1 ? cleanTranslationSegment(notedSegs[0][1]) : '',
        html: combinedHtml,
        loading: false,
        error: null,
      },
    }));
  };

  const openTafhimCombinedForAyah = (ayahNumber: number) => {
    const surahNumber = selectedSurah?.number;
    if (!surahNumber) return;

    if (tafhimData) {
      applyTafhimNoteFromDataset(tafhimData, surahNumber, ayahNumber);
      return;
    }

    // Dataset is still loading or previously failed: show spinner & retry loading instead of a false "not found"
    setActiveInlineNote((prev) => ({
      ...prev,
      [ayahNumber]: { marker: '', clauseText: '', html: '', loading: true, error: null },
    }));
    void loadTafhimDataset()
      .then((loaded) => {
        setTafhimData(loaded);
        applyTafhimNoteFromDataset(loaded, surahNumber, ayahNumber);
      })
      .catch(() => {
        setActiveInlineNote((prev) => ({
          ...prev,
          [ayahNumber]: {
            marker: '',
            clauseText: '',
            html: '',
            loading: false,
            error:
              uiLang === 'bn'
                ? 'তাফহীমুল কুরআন অফলাইন ডাটাবেস লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন অথবা অন্য তাফসীর নির্বাচন করুন।'
                : 'Could not load the offline Tafhimul Quran database. Please try again or select another tafsir.',
          },
        }));
      });
  };

  const handleToggleBnRef = (ayahNumber: number) => {
    if (bnTafsirSourceId === 'bn-tafhim') {
      if (activeInlineNote[ayahNumber]) {
        setActiveInlineNote((prev) => {
          const copy = { ...prev };
          delete copy[ayahNumber];
          return copy;
        });
      } else {
        setActiveBnApiTafsir((prev) => {
          if (!prev[ayahNumber]) return prev;
          const copy = { ...prev };
          delete copy[ayahNumber];
          return copy;
        });
        openTafhimCombinedForAyah(ayahNumber);
      }
      return;
    }

    if (activeBnApiTafsir[ayahNumber]) {
      setActiveBnApiTafsir((prev) => {
        const copy = { ...prev };
        delete copy[ayahNumber];
        return copy;
      });
    } else {
      setActiveInlineNote((prev) => {
        if (!prev[ayahNumber]) return prev;
        const copy = { ...prev };
        delete copy[ayahNumber];
        return copy;
      });
      void loadExternalTafsir('bn', bnTafsirSourceId, ayahNumber);
    }
  };

  const handleToggleEnRef = (ayahNumber: number) => {
    if (activeEnTafsir[ayahNumber]) {
      setActiveEnTafsir((prev) => {
        const copy = { ...prev };
        delete copy[ayahNumber];
        return copy;
      });
      return;
    }
    void loadExternalTafsir('en', enTafsirSourceId, ayahNumber);
  };

  const handleChangeBnTafsirSource = (nextSourceId: string, ayahNumber?: number) => {
    setBnTafsirSourceId(nextSourceId);
    saveSelectedTafsirSourceId('bn', nextSourceId);
    if (ayahNumber == null) return;
    if (nextSourceId === 'bn-tafhim') {
      setActiveBnApiTafsir((prev) => {
        const copy = { ...prev };
        delete copy[ayahNumber];
        return copy;
      });
      openTafhimCombinedForAyah(ayahNumber);
    } else {
      setActiveInlineNote((prev) => {
        const copy = { ...prev };
        delete copy[ayahNumber];
        return copy;
      });
      void loadExternalTafsir('bn', nextSourceId, ayahNumber);
    }
  };

  const handleChangeEnTafsirSource = (nextSourceId: string, ayahNumber?: number) => {
    setEnTafsirSourceId(nextSourceId);
    saveSelectedTafsirSourceId('en', nextSourceId);
    if (ayahNumber != null) {
      void loadExternalTafsir('en', nextSourceId, ayahNumber);
    }
  };

  const handleToggleArTafsir = (ayahNumber: number) => {
    if (activeArTafsir[ayahNumber]) {
      setActiveArTafsir((prev) => {
        const copy = { ...prev };
        delete copy[ayahNumber];
        return copy;
      });
      return;
    }
    void loadExternalTafsir('ar', arTafsirSourceId, ayahNumber);
  };

  const handleChangeArTafsirSource = (nextSourceId: string, ayahNumber?: number) => {
    setArTafsirSourceId(nextSourceId);
    saveSelectedTafsirSourceId('ar', nextSourceId);
    if (ayahNumber != null) {
      void loadExternalTafsir('ar', nextSourceId, ayahNumber);
    }
  };

  const handleToggleExtraTafsir = (lang: 'id' | 'ru' | 'ur', ayahNumber: number) => {
    const k = `${lang}:${ayahNumber}`;
    setMoreTafsirMenuAyah(null);
    if (activeExtraTafsir[k]) {
      setActiveExtraTafsir((prev) => {
        const copy = { ...prev };
        delete copy[k];
        return copy;
      });
      return;
    }
    const sourceId =
      lang === 'id' ? idTafsirSourceId : lang === 'ru' ? ruTafsirSourceId : urTafsirSourceId;
    void loadExternalTafsir(lang, sourceId, ayahNumber);
  };

  const handleChangeExtraTafsirSource = (
    lang: 'id' | 'ru' | 'ur',
    nextSourceId: string,
    ayahNumber?: number
  ) => {
    if (lang === 'id') setIdTafsirSourceId(nextSourceId);
    else if (lang === 'ru') setRuTafsirSourceId(nextSourceId);
    else setUrTafsirSourceId(nextSourceId);
    saveSelectedTafsirSourceId(lang, nextSourceId);
    if (ayahNumber != null) {
      void loadExternalTafsir(lang, nextSourceId, ayahNumber);
    }
  };

  const handleSetNoteStyle = (next: TafhimNoteStyle) => {
    setNoteStyle(next);
    setActiveInlineNote({});
    setPopupNote(null);
    const cur = loadTafhimPrefs();
    saveTafhimPrefs({ ...cur, noteStyle: next });
    onChangeAppSettings?.((prev) => ({ ...prev, noteStyle: next }));
  };

  const handleToggleTajweed = (next: boolean) => {
    setTajweed(next);
    const cur = loadTafhimPrefs();
    saveTafhimPrefs({ ...cur, tajweed: next });
    onChangeAppSettings?.((prev) => ({ ...prev, tajweedColors: next }));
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
    setActiveBnApiTafsir({});
    setActiveEnTafsir({});
    setActiveArTafsir({});
    setActiveExtraTafsir({});
    setMoreTafsirMenuAyah(null);
    setReciterMenuOpen(false);
    setPopupNote(null);
    setCopyMenuAyah(null);
    setSelectedWordModal(null);
    setWbwData(null);
  }, [selectedSurah?.number]);

  useEffect(() => {
    if (copyMenuAyah == null && moreTafsirMenuAyah == null && !reciterMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCopyMenuAyah(null);
        setMoreTafsirMenuAyah(null);
        setReciterMenuOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (copyMenuAyah != null && !target?.closest('[data-copy-menu-root]')) {
        setCopyMenuAyah(null);
      }
      if (moreTafsirMenuAyah != null && !target?.closest('[data-more-tafsir-root]')) {
        setMoreTafsirMenuAyah(null);
      }
      if (reciterMenuOpen && !target?.closest('[data-reader-reciter-menu]')) {
        setReciterMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [copyMenuAyah, moreTafsirMenuAyah, reciterMenuOpen]);

  // Fetch genuine Word-by-Word data (9 languages, Root Word/Lemma/POS, word positions matching Quran.com timestamps)
  useEffect(() => {
    if (!selectedSurah) return;
    let active = true;
    if (readingPrefs.wordByWordMode) setWbwLoading(true);
    fetchSurahWbw(selectedSurah.number, activeWbwLang)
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
  }, [selectedSurah?.number, readingPrefs.wordByWordMode, activeWbwLang]);

  // Fetch extra selected translations (cached offline automatically in IndexedDB)
  useEffect(() => {
    if (!selectedSurah || !selectedTranslationIds || selectedTranslationIds.length === 0) {
      setExtraTranslations({});
      return;
    }
    const extraIds = selectedTranslationIds.filter(
      (id) => id !== 'bn.bengali' && id !== 'en.sahih'
    );
    if (extraIds.length === 0) {
      setExtraTranslations({});
      return;
    }
    let active = true;
    Promise.all(
      extraIds.map(async (edId) => {
        try {
          const map = await fetchTranslationSurah(edId, selectedSurah.number);
          return [edId, map] as const;
        } catch {
          return [edId, {}] as const;
        }
      })
    ).then((entries) => {
      if (!active) return;
      const next: Record<string, Record<number, string>> = {};
      for (const [id, m] of entries) {
        if (Object.keys(m).length > 0) next[id] = m;
      }
      setExtraTranslations(next);
    });
    return () => {
      active = false;
    };
  }, [selectedSurah, selectedTranslationIds]);

  // Sync display toggles with global AppSettingsPrefs (Quick Tools / Settings)
  useEffect(() => {
    if (!appSettings) return;
    setShowArabic(appSettings.showArabic);
    setShowBangla(appSettings.showTranslation && appSettings.showBanglaTranslation);
    setShowEnglish(appSettings.showTranslation && appSettings.showEnglishTranslation);
    setShowTranslit(appSettings.showTransliteration);
    setTajweed(appSettings.tajweedColors);
    setShowInlineGloss(appSettings.showInlineGloss);
    setNoteStyle(appSettings.noteStyle);
  }, [
    appSettings,
    appSettings?.showArabic,
    appSettings?.showTranslation,
    appSettings?.showBanglaTranslation,
    appSettings?.showEnglishTranslation,
    appSettings?.showTransliteration,
    appSettings?.tajweedColors,
    appSettings?.showInlineGloss,
    appSettings?.noteStyle,
  ]);

  // Handle Jump-to-Ayah / Subject / Daily Ayah deep-links
  const lastJumpNonceRef = useRef<number | null>(null);
  useEffect(() => {
    if (!jumpToAyah || !selectedSurah || loading) return;
    if (jumpToAyah.surahNumber !== selectedSurah.number) return;
    if (lastJumpNonceRef.current === jumpToAyah.nonce) return;
    const node = ayahRefs.current[jumpToAyah.ayahNumber];
    if (!node) return;
    lastJumpNonceRef.current = jumpToAyah.nonce;
    const timer = window.setTimeout(() => {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (jumpToAyah.openTafsir) {
        handleToggleBnRef(jumpToAyah.ayahNumber);
      }
    }, 180);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpToAyah, selectedSurah?.number, loading, ayahs.length]);

  // Audio Follow Along: smoothly scroll to the currently active ayah while playing
  useEffect(() => {
    if (!readingPrefs.autoScrollFollow || !isPlaying || activeAyahNumber == null) return;
    const node = ayahRefs.current[activeAyahNumber];
    if (!node) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      node.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [activeAyahNumber, isPlaying, readingPrefs.autoScrollFollow, selectedSurah?.number]);

  // Keep currently recited word inside the readable viewport for long ayahs (e.g. mobile / Ayat al-Kursi)
  useEffect(() => {
    if (!readingPrefs.autoScrollFollow || !isPlaying || !activeWordRange) return;
    const container = ayahRefs.current[activeWordRange.ayahNumber];
    if (!container) return;
    const wordEl = container.querySelector('[data-active-word="true"]') as HTMLElement | null;
    if (!wordEl) return;
    const rect = wordEl.getBoundingClientRect();
    const safeTop = 84;
    const safeBottom = window.innerHeight - (audioPlayerVisible ? 168 : 90);
    if (rect.top < safeTop || rect.bottom > safeBottom) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      wordEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }
  }, [
    activeWordRange?.ayahNumber,
    activeWordRange?.startWord,
    activeWordRange?.endWord,
    isPlaying,
    readingPrefs.autoScrollFollow,
    audioPlayerVisible,
  ]);

  const getAyahTextParts = (ayah: AyahItem) => {
    const tv = getTafhimEntryForAyah(ayah.numberInSurah);
    const bnText = tv
      ? tv.segments.map((s) => cleanTranslationSegment(s[1])).filter(Boolean).join(' ')
      : ayah.bangla;
    const arText = tv?.arabic || ayah.arabic;
    const enText = ayah.english;
    return { arText, bnText, enText };
  };

  const handleCopy = (ayah: AyahItem, part: 'all' | 'ar' | 'bn' | 'en' = 'all') => {
    if (!selectedSurah) return;
    const { arText, bnText, enText } = getAyahTextParts(ayah);
    const header = `${selectedSurah.englishName} (${selectedSurah.number}:${ayah.numberInSurah})`;
    const text =
      part === 'ar'
        ? `${arText}\n\n— ${header}`
        : part === 'bn'
        ? `${bnText}\n\n— ${header}`
        : part === 'en'
        ? `${enText}\n\n— ${header}`
        : [header, arText, showBangla ? bnText : '', showEnglish ? enText : '']
            .filter(Boolean)
            .join('\n\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    const key = `${ayah.numberInSurah}:${part}`;
    setCopiedId(key);
    setCopyMenuAyah(null);
    setTimeout(() => setCopiedId((cur) => (cur === key ? null : cur)), 1600);
  };

  const handleShareAyah = async (ayah: AyahItem) => {
    if (!selectedSurah) return;
    const { arText, bnText, enText } = getAyahTextParts(ayah);
    const header = `${selectedSurah.englishName} (${selectedSurah.number}:${ayah.numberInSurah})`;
    const text = [header, arText, showBangla ? bnText : '', showEnglish ? enText : '']
      .filter(Boolean)
      .join('\n\n');
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: header, text });
        setSharedId(ayah.numberInSurah);
        setTimeout(() => setSharedId((cur) => (cur === ayah.numberInSurah ? null : cur)), 1600);
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    navigator.clipboard?.writeText(text).catch(() => {});
    setSharedId(ayah.numberInSurah);
    setTimeout(() => setSharedId((cur) => (cur === ayah.numberInSurah ? null : cur)), 1600);
  };

  const bookmarkedKeys = useMemo(
    () => new Set(bookmarks.map((b) => `${b.surahNumber}:${b.ayahNumber}`)),
    [bookmarks]
  );

  const wordSyncReciters = useMemo(() => {
    const surahNum = selectedSurah?.number;
    return RECITERS.filter(
      (r) =>
        hasReciterWordSyncForMode(r, audioMode) &&
        (!r.availableSurahs || !surahNum || r.availableSurahs.includes(surahNum))
    );
  }, [audioMode, selectedSurah?.number]);

  const actionsRef = useRef({
    onPlayAyah,
    onToggleBookmark,
    onTogglePin,
    onAddNote,
    handleCopy,
    handleShareAyah,
    handleToggleArTafsir,
    handleToggleExtraTafsir,
    handleFootnoteClick,
    handleToggleBnRef,
    handleToggleEnRef,
    handleChangeBnTafsirSource,
    handleChangeEnTafsirSource,
    handleChangeArTafsirSource,
    handleChangeExtraTafsirSource,
    openTafhimCombinedForAyah,
    loadExternalTafsir,
    onOpenOfflineCenter,
    selectedSurah,
    bnTafsirSourceId,
    enTafsirSourceId,
    arTafsirSourceId,
    idTafsirSourceId,
    ruTafsirSourceId,
    urTafsirSourceId,
  });
  actionsRef.current = {
    onPlayAyah,
    onToggleBookmark,
    onTogglePin,
    onAddNote,
    handleCopy,
    handleShareAyah,
    handleToggleArTafsir,
    handleToggleExtraTafsir,
    handleFootnoteClick,
    handleToggleBnRef,
    handleToggleEnRef,
    handleChangeBnTafsirSource,
    handleChangeEnTafsirSource,
    handleChangeArTafsirSource,
    handleChangeExtraTafsirSource,
    openTafhimCombinedForAyah,
    loadExternalTafsir,
    onOpenOfflineCenter,
    selectedSurah,
    bnTafsirSourceId,
    enTafsirSourceId,
    arTafsirSourceId,
    idTafsirSourceId,
    ruTafsirSourceId,
    urTafsirSourceId,
  };

  const cardActions = useMemo<QuranAyahCardActions>(
    () => ({
      setAyahRef: (ayahNumber, el) => {
        ayahRefs.current[ayahNumber] = el;
      },
      onPlayAyah: (ayah) => actionsRef.current.onPlayAyah(ayah),
      onOpenActionMenu: (ayah) => setActionMenuAyah(ayah),
      onToggleBookmark: (ayah) => {
        const s = actionsRef.current.selectedSurah;
        if (s) actionsRef.current.onToggleBookmark(s, ayah);
      },
      onTogglePin: (ayah) => {
        const s = actionsRef.current.selectedSurah;
        if (s) actionsRef.current.onTogglePin?.(s, ayah);
      },
      onAddNote: (ayah) => {
        const s = actionsRef.current.selectedSurah;
        if (s) actionsRef.current.onAddNote?.(s, ayah);
      },
      onToggleCopyMenu: (ayahNumber) =>
        setCopyMenuAyah((cur) => (cur === ayahNumber ? null : ayahNumber)),
      onCopy: (ayah, part) => actionsRef.current.handleCopy(ayah, part),
      onShareAyah: (ayah) => void actionsRef.current.handleShareAyah(ayah),
      onOpenFullTafsir: (ayahNumber, lang, sourceId) =>
        setFullTafsirState({ ayahNumber, lang, sourceId }),
      onToggleArTafsir: (ayahNumber) => actionsRef.current.handleToggleArTafsir(ayahNumber),
      onToggleMoreTafsirMenu: (ayahNumber) =>
        setMoreTafsirMenuAyah((prev) => (prev === ayahNumber ? null : ayahNumber)),
      onToggleExtraTafsir: (lang, ayahNumber) =>
        actionsRef.current.handleToggleExtraTafsir(lang, ayahNumber),
      onSelectWord: (ayahNumber, wordIndex) =>
        setSelectedWordModal({ ayahNumber, wordIndex }),
      onFootnoteClick: (ayahNumber, note) =>
        actionsRef.current.handleFootnoteClick(ayahNumber, note),
      onToggleBnRef: (ayahNumber) => actionsRef.current.handleToggleBnRef(ayahNumber),
      onToggleEnRef: (ayahNumber) => actionsRef.current.handleToggleEnRef(ayahNumber),
      onChangeBnSource: (sourceId, ayahNumber) =>
        actionsRef.current.handleChangeBnTafsirSource(sourceId, ayahNumber),
      onChangeEnSource: (sourceId, ayahNumber) =>
        actionsRef.current.handleChangeEnTafsirSource(sourceId, ayahNumber),
      onChangeArSource: (sourceId, ayahNumber) =>
        actionsRef.current.handleChangeArTafsirSource(sourceId, ayahNumber),
      onChangeExtraSource: (lang, sourceId, ayahNumber) =>
        actionsRef.current.handleChangeExtraTafsirSource(lang, sourceId, ayahNumber),
      onRetryBn: (ayahNumber) => {
        const src = actionsRef.current.bnTafsirSourceId;
        if (src === 'bn-tafhim') actionsRef.current.openTafhimCombinedForAyah(ayahNumber);
        else void actionsRef.current.loadExternalTafsir('bn', src, ayahNumber);
      },
      onRetryEn: (ayahNumber) =>
        void actionsRef.current.loadExternalTafsir(
          'en',
          actionsRef.current.enTafsirSourceId,
          ayahNumber
        ),
      onRetryAr: (ayahNumber) =>
        void actionsRef.current.loadExternalTafsir(
          'ar',
          actionsRef.current.arTafsirSourceId,
          ayahNumber
        ),
      onRetryExtra: (lang, ayahNumber) => {
        const src =
          lang === 'id'
            ? actionsRef.current.idTafsirSourceId
            : lang === 'ru'
            ? actionsRef.current.ruTafsirSourceId
            : actionsRef.current.urTafsirSourceId;
        void actionsRef.current.loadExternalTafsir(lang, src, ayahNumber);
      },
      onCloseBnPanel: (ayahNumber) => {
        setActiveInlineNote((prev) => {
          if (!prev[ayahNumber]) return prev;
          const copy = { ...prev };
          delete copy[ayahNumber];
          return copy;
        });
        setActiveBnApiTafsir((prev) => {
          if (!prev[ayahNumber]) return prev;
          const copy = { ...prev };
          delete copy[ayahNumber];
          return copy;
        });
      },
      onCloseEnPanel: (ayahNumber) =>
        setActiveEnTafsir((prev) => {
          const copy = { ...prev };
          delete copy[ayahNumber];
          return copy;
        }),
      onCloseArPanel: (ayahNumber) =>
        setActiveArTafsir((prev) => {
          const copy = { ...prev };
          delete copy[ayahNumber];
          return copy;
        }),
      onCloseExtraPanel: (lang, ayahNumber) =>
        setActiveExtraTafsir((prev) => {
          const copy = { ...prev };
          delete copy[`${lang}:${ayahNumber}`];
          return copy;
        }),
      onOpenOfflineCenter: () => actionsRef.current.onOpenOfflineCenter?.(),
    }),
    []
  );

  const prevSurah = selectedSurah ? surahs.find((s) => s.number === selectedSurah.number - 1) : null;
  const nextSurah = selectedSurah ? surahs.find((s) => s.number === selectedSurah.number + 1) : null;

  const cardClass = dark
    ? 'bg-[#080f0d] border-[#d6b36a]/20 text-[#f5f2ea]'
    : 'bg-[#ffffff] border-[#052e24]/10 text-[#052e24]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] gap-4 lg:gap-6 xl:gap-8 items-start">
      {/* Sticky Minimal Mobile Top Reader Header: < | সূরা ▾ | ⚙ */}
      <div className="md:hidden sticky top-0 z-25 -mx-3 -mt-4 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 bg-[var(--nq-bg)]/95 backdrop-blur-md border-b border-[var(--nq-border)]/50 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onBackToDirectory && onBackToDirectory()}
          aria-label={uiLang === 'bn' ? 'হোমে ফিরে যান' : 'Back'}
          className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (onOpenJump) onOpenJump();
            else setMobileSurahOpen((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 rounded-xl hover:bg-[var(--nq-sand)] text-[var(--nq-text)] font-bold font-bengali text-[15px] cursor-pointer truncate max-w-[60vw]"
        >
          <span className="truncate">
            {selectedSurah
              ? uiLang === 'bn'
                ? getSurahBnName(selectedSurah.number, selectedSurah.englishName)
                : selectedSurah.englishName
              : uiLang === 'bn'
                ? 'সূরা'
                : 'Surah'}
          </span>
          <ChevronDown className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (onOpenQuickTools) onOpenQuickTools();
            else setShowControls((v) => !v);
          }}
          aria-label={uiLang === 'bn' ? 'কুইক টুলস' : 'Quick Tools'}
          className="w-10 h-10 -mr-1 rounded-xl flex items-center justify-center text-[var(--nq-brand)] hover:bg-[var(--nq-sand)] cursor-pointer shrink-0"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Tablet Quick Surah Picker Bar (Desktop has permanent rail, Mobile uses sticky header) */}
      <div className="hidden md:flex lg:hidden items-stretch gap-2">
        <button
          type="button"
          disabled={!prevSurah}
          onClick={() => prevSurah && onSelectSurah(prevSurah)}
          aria-label={uiLang === 'bn' ? 'পূর্ববর্তী সূরা' : 'Previous Surah'}
          className={`flex w-12 min-h-[52px] rounded-2xl border items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 transition ${cardClass}`}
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
          className={`flex w-12 min-h-[52px] rounded-2xl border items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 transition ${cardClass}`}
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
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-75" />
            <input
              type="text"
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              placeholder={uiLang === 'bn' ? 'সূরা খুঁজুন (নাম বা নম্বর)...' : 'Search Surah name or #...'}
              className={`w-full pl-9 pr-3 py-2 text-sm rounded-xl border outline-none transition ${
                dark
                  ? 'bg-[#080f0d] border-white/15 focus:border-[#d6b36a] text-white placeholder:text-white/60'
                  : 'bg-[#f8f6f0] border-[#052e24]/20 focus:border-[#052e24] placeholder:text-[#052e24]/65'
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
                        active && !dark ? 'text-[#d4ddd7]' : 'opacity-80'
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
        <div className="max-w-[960px] xl:max-w-[1060px] xl:mx-auto space-y-5 lg:space-y-6">
        {selectedSurah && (
          <div className="relative rounded-2xl overflow-hidden shadow-xs bg-[var(--nq-sand)] text-[var(--nq-text)] border border-[var(--nq-border)]">
            <img
              src={kaabaBanner}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className={`pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-right ${
                dark ? 'opacity-20 mix-blend-luminosity' : 'opacity-85 mix-blend-multiply'
              }`}
            />
            <div
              className={`pointer-events-none absolute inset-0 ${
                dark
                  ? 'bg-gradient-to-r from-[#171310]/95 via-[#171310]/85 to-[#171310]/40'
                  : 'bg-gradient-to-r from-[var(--nq-bg)]/95 via-[var(--nq-bg)]/80 to-transparent'
              }`}
            />
            <div className="relative px-4 sm:px-6 py-4 sm:py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0">
                {onBackToDirectory && (
                  <button
                    type="button"
                    onClick={onBackToDirectory}
                    className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 mb-2.5 rounded-xl bg-[var(--nq-bg)]/90 hover:bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs font-bold font-bengali text-[var(--nq-brand)] cursor-pointer transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {uiLang === 'bn' ? 'হোম / সূরা তালিকা' : 'Back to Home'}
                  </button>
                )}
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--nq-brand)]/80">
                  {selectedSurah.englishName} ·{' '}
                  {selectedSurah.revelationType === 'Meccan'
                    ? uiLang === 'bn'
                      ? 'মাক্কী'
                      : 'Meccan'
                    : uiLang === 'bn'
                    ? 'মাদানী'
                    : 'Medinan'}{' '}
                  · {uiLang === 'bn' ? toBnDigits(selectedSurah.numberOfAyahs) : selectedSurah.numberOfAyahs}{' '}
                  {uiLang === 'bn' ? 'আয়াত' : 'Ayahs'}
                </p>
                <h2 className="text-xl sm:text-3xl font-bold mt-1 flex items-center gap-3 flex-wrap text-[var(--nq-text)]">
                  <span className="font-bengali">
                    {uiLang === 'bn'
                      ? `${toBnDigits(selectedSurah.number)}. ${getSurahBnName(selectedSurah.number, selectedSurah.englishName)}`
                      : `${selectedSurah.number}. ${selectedSurah.englishName}`}
                  </span>
                  <span dir="rtl" lang="ar" className="font-arabic text-[var(--nq-brand)] font-normal text-2xl sm:text-3xl">
                    {selectedSurah.name}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm font-bengali text-[var(--nq-muted)] mt-0.5">
                  {uiLang === 'bn'
                    ? getSurahBnMeaning(selectedSurah.number, selectedSurah.englishNameTranslation)
                    : selectedSurah.englishNameTranslation}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={onPlayFullSurah}
                  className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--nq-brand)] hover:bg-[var(--nq-brand-deep)] text-[var(--nq-brand-fg)] text-xs sm:text-sm font-semibold font-bengali shadow-xs transition cursor-pointer"
                >
                  {isPlaying && audioMode === 'surah' ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                  <span>
                    {isPlaying && audioMode === 'surah'
                      ? uiLang === 'bn'
                        ? 'বিরত করুন'
                        : 'Pause Surah'
                      : uiLang === 'bn'
                      ? 'সম্পূর্ণ সূরা শুনুন'
                      : 'Play Full Surah'}
                  </span>
                </button>

                {/* Active Qari & Verified Word-Sync Switcher */}
                {activeReciter && (
                  <div className="relative" data-reader-reciter-menu>
                    <button
                      type="button"
                      onClick={() => setReciterMenuOpen((v) => !v)}
                      aria-expanded={reciterMenuOpen}
                      aria-label={uiLang === 'bn' ? 'কারী ও শব্দ সিঙ্ক নির্বাচন' : 'Select Qari for Word Sync'}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-[var(--nq-bg)]/90 hover:bg-[var(--nq-surface)] border border-[var(--nq-border)] text-xs font-semibold font-bengali text-[var(--nq-text)] cursor-pointer transition max-w-[230px] sm:max-w-[270px]"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[var(--nq-brand)] shrink-0" />
                      <span className="truncate">
                        {uiLang === 'bn' ? activeReciter.nameBn || activeReciter.name : activeReciter.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                          wordSyncActive
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : wordSyncSupported
                            ? 'bg-[#d6b36a]/20 text-[#7a5a18] dark:text-[#f0d99a]'
                            : 'bg-black/8 dark:bg-white/10 opacity-75'
                        }`}
                      >
                        <Sparkles className="w-2.5 h-2.5 shrink-0" />
                        {wordSyncActive
                          ? uiLang === 'bn'
                            ? 'শব্দ সিঙ্ক চালু'
                            : 'Synced'
                          : wordSyncSupported
                          ? uiLang === 'bn'
                            ? 'শব্দ সিঙ্ক'
                            : 'Word Sync'
                          : uiLang === 'bn'
                          ? 'শুধু অডিও'
                          : 'Audio Only'}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
                    </button>

                    {reciterMenuOpen && (
                      <div
                        className={`absolute left-0 sm:left-auto sm:right-0 top-12 z-40 w-[min(300px,88vw)] rounded-2xl border shadow-2xl overflow-hidden ${
                          dark
                            ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                            : 'bg-white border-[#052e24]/15 text-[#052e24]'
                        }`}
                      >
                        <div className="px-3.5 py-2.5 border-b border-current/10 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider font-bengali opacity-80">
                            {uiLang === 'bn'
                              ? 'যাচাইকৃত শব্দ-সিঙ্ক কারীগণ'
                              : 'Verified Word-Sync Qaris'}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d6b36a]/20 text-[#8a6a1f] dark:text-[#f0d99a] font-bold">
                            {wordSyncReciters.length}
                          </span>
                        </div>

                        {!wordSyncSupported && (
                          <p className="px-3.5 py-2 text-[11px] leading-snug font-bengali bg-amber-500/10 text-amber-800 dark:text-amber-200 border-b border-current/10">
                            {uiLang === 'bn'
                              ? 'বর্তমান কারীর শব্দ-স্তরের টাইমস্ট্যাম্প নেই — নিচের কারী নির্বাচন করলে শব্দে শব্দে হাইলাইট চালু হবে।'
                              : 'Current Qari has no verified word timings in this mode. Select a Qari below for word highlighting.'}
                          </p>
                        )}

                        <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
                          {wordSyncReciters.map((rec) => {
                            const selected = rec.id === activeReciter.id;
                            return (
                              <button
                                key={rec.id}
                                type="button"
                                onClick={() => {
                                  onSelectReciter?.(rec);
                                  setReciterMenuOpen(false);
                                }}
                                className={`w-full min-h-[42px] px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-bengali cursor-pointer transition ${
                                  selected
                                    ? 'bg-[#d6b36a] text-[#052e24] font-bold'
                                    : dark
                                    ? 'hover:bg-white/10'
                                    : 'hover:bg-[#f2ebe2]'
                                }`}
                              >
                                <span className="min-w-0">
                                  <span className="block truncate">
                                    {uiLang === 'bn' ? rec.nameBn || rec.name : rec.name}
                                  </span>
                                  <span className="block text-[10px] opacity-70 truncate">
                                    {rec.style} · {rec.riwayah}
                                  </span>
                                </span>
                                {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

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
                    className={`hidden md:inline-flex items-center justify-center gap-1.5 min-h-[42px] min-w-[42px] px-3 py-2 rounded-xl border text-sm font-medium transition cursor-pointer disabled:opacity-60 ${
                      isSurahOfflineSaved
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-800 dark:text-emerald-200 hover:bg-red-500/15 hover:border-red-400/40'
                        : 'bg-[var(--nq-bg)]/90 hover:bg-[var(--nq-surface)] border-[var(--nq-border)] text-[var(--nq-brand)]'
                    }`}
                  >
                    {offlineDownloading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--nq-brand)]" />
                    ) : isSurahOfflineSaved ? (
                      <Trash2 className="w-4 h-4" />
                    ) : (
                      <Download className="w-4 h-4" />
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
                  className="hidden md:inline-flex items-center justify-center gap-1.5 min-h-[42px] min-w-[42px] px-3.5 py-2 rounded-xl bg-[var(--nq-bg)]/90 hover:bg-[var(--nq-surface)] border border-[var(--nq-border)] text-[var(--nq-brand)] text-sm cursor-pointer transition"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span className="hidden sm:inline font-bengali">
                    {uiLang === 'bn' ? 'ফন্ট ও সেটিংস' : 'Fonts & Display'}
                  </span>
                </button>
              </div>
            </div>

            {showControls && (
              <div className="relative z-10 px-4 sm:px-6 py-4 sm:py-5 bg-[var(--nq-surface)] text-[var(--nq-text)] border-t border-[var(--nq-border)] space-y-4 text-xs sm:text-[13px]">
                {/* Toggles Row */}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                    <input
                      type="checkbox"
                      checked={showArabic}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setShowArabic(checked);
                        onChangeAppSettings?.((prev) => ({ ...prev, showArabic: checked }));
                      }}
                      className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                    />
                    <span>{uiLang === 'bn' ? 'আরবি পাঠ্য' : 'Arabic Text'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                    <input
                      type="checkbox"
                      checked={showBangla}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setShowBangla(checked);
                        onChangeAppSettings?.((prev) => ({
                          ...prev,
                          showBanglaTranslation: checked,
                          showTranslation: checked ? true : prev.showEnglishTranslation,
                        }));
                      }}
                      className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                    />
                    <span>{uiLang === 'bn' ? 'বাংলা অনুবাদ' : 'Bangla Translation'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                    <input
                      type="checkbox"
                      checked={showEnglish}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setShowEnglish(checked);
                        onChangeAppSettings?.((prev) => ({
                          ...prev,
                          showEnglishTranslation: checked,
                          showTranslation: checked ? true : prev.showBanglaTranslation,
                        }));
                      }}
                      className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                    />
                    <span>{uiLang === 'bn' ? 'ইংরেজি অনুবাদ' : 'English Translation'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                    <input
                      type="checkbox"
                      checked={showTranslit}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setShowTranslit(checked);
                        onChangeAppSettings?.((prev) => ({ ...prev, showTransliteration: checked }));
                      }}
                      className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                    />
                    <span>{uiLang === 'bn' ? 'উচ্চারণ' : 'Transliteration'}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                    <input
                      type="checkbox"
                      checked={tajweed}
                      onChange={(e) => handleToggleTajweed(e.target.checked)}
                      className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                    />
                    <span>{uiLang === 'bn' ? 'কালার তাজবীদ' : 'Tajweed Colors'}</span>
                  </label>
                  {onOpenTajweedGuide && (
                    <button
                      type="button"
                      onClick={onOpenTajweedGuide}
                      className="text-[11.5px] font-semibold text-[var(--nq-brand)] hover:underline font-bengali cursor-pointer -ml-1"
                    >
                      {uiLang === 'bn' ? '(নিয়মাবলি)' : '(Guide)'}
                    </button>
                  )}
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                    <input
                      type="checkbox"
                      checked={readingPrefs.autoScrollFollow}
                      onChange={(e) =>
                        onChangeReadingPrefs({
                          ...readingPrefs,
                          autoScrollFollow: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                    />
                    <span>
                      {uiLang === 'bn' ? 'অডিও ফলো-অ্যালং স্ক্রোল' : 'Auto-Scroll with Audio'}
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                    <input
                      type="checkbox"
                      checked={readingPrefs.wordByWordMode}
                      onChange={(e) =>
                        onChangeReadingPrefs({
                          ...readingPrefs,
                          wordByWordMode: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                    />
                    <span>
                      {uiLang === 'bn' ? 'শব্দভিত্তিক শেখা (ক্লিকেবল)' : 'Word Learning Mode'}
                    </span>
                  </label>
                  {readingPrefs.wordByWordMode && (
                    <>
                      <label className="inline-flex items-center gap-2 cursor-pointer font-bengali font-medium text-[var(--nq-text)]">
                        <input
                          type="checkbox"
                          checked={showInlineGloss}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setShowInlineGloss(checked);
                            onChangeAppSettings?.((prev) => ({ ...prev, showInlineGloss: checked }));
                          }}
                          className="w-4 h-4 accent-[var(--nq-brand)] cursor-pointer"
                        />
                        <span>
                          {uiLang === 'bn' ? 'শব্দের নিচে অর্থ দেখান' : 'Show Word Meanings'}
                        </span>
                      </label>
                      {onChangeAppSettings && (
                        <label className="inline-flex items-center gap-1.5 font-bengali font-medium text-[var(--nq-text)]">
                          <span className="text-[var(--nq-text-secondary)]">
                            {uiLang === 'bn' ? 'শব্দার্থের ভাষা:' : 'WBW Language:'}
                          </span>
                          <select
                            value={activeWbwLang}
                            onChange={(e) =>
                              onChangeAppSettings((prev) => ({
                                ...prev,
                                wbwLang: e.target.value as WbwLang,
                              }))
                            }
                            className="h-7 rounded-lg bg-[var(--nq-sand)] border border-[var(--nq-border)] px-2 text-xs font-semibold text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                          >
                            {(Object.keys(WBW_LANGUAGE_NAMES) as WbwLang[]).map((code) => (
                              <option key={code} value={code}>
                                {uiLang === 'bn'
                                  ? WBW_LANGUAGE_NAMES[code].bn
                                  : WBW_LANGUAGE_NAMES[code].en}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </>
                  )}
                </div>

                {/* Font Customization Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-3 border-t border-[var(--nq-border)]">
                  <div className="space-y-1.5">
                    <label className="block font-bold text-[var(--nq-brand)] font-bengali">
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
                      className="w-full h-9 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] px-2.5 text-xs font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                    >
                      <option value="Scheherazade New">Scheherazade New (Classic)</option>
                      <option value="Amiri Quran">Amiri Quran (Uthmani)</option>
                      <option value="Amiri">Amiri (Naskh)</option>
                      <option value="Noto Naskh Arabic">Noto Naskh Arabic</option>
                    </select>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-[var(--nq-text-secondary)] font-semibold font-bengali">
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
                        className="flex-1 nq-slider"
                      />
                      <span className="tabular-nums w-10 text-right font-bold text-[var(--nq-brand)]">
                        {arabicSize}px
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-bold text-[var(--nq-brand)] font-bengali">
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
                      className="w-full h-9 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] px-2.5 text-xs font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                    >
                      <option value="Hind Siliguri">Hind Siliguri (Clear)</option>
                      <option value="Noto Sans Bengali">Noto Sans Bengali</option>
                      <option value="Noto Serif Bengali">Noto Serif Bengali</option>
                    </select>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-[var(--nq-text-secondary)] font-semibold font-bengali">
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
                        className="flex-1 nq-slider"
                      />
                      <span className="tabular-nums w-10 text-right font-bold text-[var(--nq-brand)]">
                        {readingPrefs.banglaSize}px
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-bold text-[var(--nq-brand)] font-bengali">
                      {uiLang === 'bn' ? 'ইংরেজি ও লাইন ফাঁকা' : 'English & Spacing'}
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--nq-text-secondary)] font-semibold font-bengali">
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
                        className="flex-1 nq-slider"
                      />
                      <span className="tabular-nums w-10 text-right font-bold text-[var(--nq-brand)]">
                        {readingPrefs.englishSize}px
                      </span>
                    </div>
                    <div className="flex items-center gap-1 bg-[var(--nq-sand)] p-1 rounded-xl border border-[var(--nq-border)]/70">
                      {(['compact', 'normal', 'spacious'] as LineSpacingOption[]).map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() =>
                            onChangeReadingPrefs({ ...readingPrefs, lineSpacing: sp })
                          }
                          className={`flex-1 py-1 rounded-lg font-semibold cursor-pointer font-bengali transition-colors ${
                            readingPrefs.lineSpacing === sp
                              ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                              : 'text-[var(--nq-text-secondary)] hover:text-[var(--nq-text)]'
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

                {/* Default Tafsir Sources (All 6 Languages · 29 Books) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-[var(--nq-border)]">
                  <div className="space-y-1.5">
                    <label className="block font-bold text-[var(--nq-brand)] font-bengali">
                      {uiLang === 'bn' ? 'বাংলা তাফসীর (১০)' : 'Bengali Tafsir (10)'}
                    </label>
                    <select
                      value={bnTafsirSourceId}
                      onChange={(e) => handleChangeBnTafsirSource(e.target.value)}
                      className="w-full h-9 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] px-2.5 text-xs font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)] font-bengali"
                    >
                      {BN_TAFSIR_SOURCES.map((src) => (
                        <option key={src.id} value={src.id}>
                          {src.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block font-bold text-[var(--nq-brand)] font-bengali">
                      {uiLang === 'bn' ? 'আরবি তাফসীর (১০)' : 'Arabic Tafsir (10)'}
                    </label>
                    <select
                      value={arTafsirSourceId}
                      onChange={(e) => handleChangeArTafsirSource(e.target.value)}
                      className="w-full h-9 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] px-2.5 text-xs font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)] font-bengali"
                    >
                      {AR_TAFSIR_SOURCES.map((src) => (
                        <option key={src.id} value={src.id}>
                          {src.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block font-bold text-[var(--nq-brand)] font-bengali">
                      {uiLang === 'bn' ? 'ইংরেজি তাফসীর (৪)' : 'English Tafsir (4)'}
                    </label>
                    <select
                      value={enTafsirSourceId}
                      onChange={(e) => handleChangeEnTafsirSource(e.target.value)}
                      className="w-full h-9 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] px-2.5 text-xs font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                    >
                      {EN_TAFSIR_SOURCES.map((src) => (
                        <option key={src.id} value={src.id}>
                          {src.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  {(['id', 'ru', 'ur'] as const).map((langCode) => {
                    const list = getTafsirSourcesByLang(langCode);
                    const curVal =
                      langCode === 'id'
                        ? idTafsirSourceId
                        : langCode === 'ru'
                        ? ruTafsirSourceId
                        : urTafsirSourceId;
                    const lMeta = TAFSIR_LANG_META[langCode];
                    return (
                      <div key={langCode} className="space-y-1.5">
                        <label className="block font-bold text-[var(--nq-brand)] font-bengali">
                          {uiLang === 'bn'
                            ? `${lMeta.labelBn} তাফসীর (${toBnDigits(list.length)})`
                            : `${lMeta.labelEn} Tafsir (${list.length})`}
                        </label>
                        <select
                          value={curVal}
                          onChange={(e) => handleChangeExtraTafsirSource(langCode, e.target.value)}
                          className="w-full h-9 rounded-xl bg-[var(--nq-sand)] border border-[var(--nq-border)] px-2.5 text-xs font-medium text-[var(--nq-text)] outline-none focus:border-[var(--nq-brand)]"
                        >
                          {list.map((src) => (
                            <option key={src.id} value={src.id}>
                              {src.shortName}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>

                {/* Note style & Reset */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--nq-border)]">
                  <div className="inline-flex items-center gap-1 bg-[var(--nq-sand)] p-1 rounded-xl border border-[var(--nq-border)]/70">
                    {(['inline', 'popup'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleSetNoteStyle(st)}
                        className={`px-3 py-1 rounded-lg font-semibold cursor-pointer font-bengali transition-colors ${
                          noteStyle === st
                            ? 'bg-[var(--nq-brand)] text-[var(--nq-brand-fg)]'
                            : 'text-[var(--nq-text-secondary)] hover:text-[var(--nq-text)]'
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] border border-[var(--nq-border)] text-[var(--nq-text)] font-semibold cursor-pointer font-bengali transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[var(--nq-brand)]" />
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
              <div className="mt-4 text-left">
                <AyahTafsirPanel
                  lang="bn"
                  dark={dark}
                  surahName={selectedSurah.englishName}
                  surahNumber={selectedSurah.number}
                  ayahNumber={1}
                  verseRangeLabel="বিসমিল্লাহ"
                  bookName="তাফহীমুল কুরআন (অফলাইন)"
                  author="সাইয়েদ আবুল আ'লা মওদুদী"
                  provider="অফলাইন ডাটাবেস (Tafhimul Quran)"
                  markerLabel={activeInlineNote[0].marker}
                  clauseText={activeInlineNote[0].clauseText}
                  html={activeInlineNote[0].html}
                  plainText={stripHtmlToPlainText(activeInlineNote[0].html)}
                  fontFamily={banglaFontStack}
                  baseFontSize={Math.max(14, readingPrefs.banglaSize - 1)}
                  onClose={() =>
                    setActiveInlineNote((prev) => {
                      const copy = { ...prev };
                      delete copy[0];
                      return copy;
                    })
                  }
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
              const ayahNum = ayah.numberInSurah;
              const isCurrent = activeAyahNumber === ayahNum;
              const showWordHit =
                wordSyncActive &&
                isCurrent &&
                activeWordRange != null &&
                activeWordRange.ayahNumber === ayahNum;
              const isBookmarked = selectedSurah
                ? bookmarkedKeys.has(`${selectedSurah.number}:${ayahNum}`)
                : false;
              const isPinned = Boolean(
                selectedSurah && pinnedKeys?.has(`${selectedSurah.number}:${ayahNum}`)
              );

              return (
                <QuranAyahCard
                  key={ayah.number}
                  ayah={ayah}
                  surah={selectedSurah}
                  uiLang={uiLang}
                  dark={dark}
                  cardClass={cardClass}
                  isCurrent={isCurrent}
                  isAyahPlaying={isCurrent && isPlaying}
                  activeStartWord={showWordHit ? activeWordRange.startWord : null}
                  activeEndWord={showWordHit ? activeWordRange.endWord : null}
                  isBookmarked={isBookmarked}
                  isPinned={isPinned}
                  hasPinAction={Boolean(onTogglePin)}
                  hasNoteAction={Boolean(onAddNote)}
                  showArabic={showArabic}
                  showBangla={showBangla}
                  showEnglish={showEnglish}
                  showTranslit={showTranslit}
                  tajweed={tajweed}
                  wordByWordMode={readingPrefs.wordByWordMode}
                  showInlineGloss={showInlineGloss}
                  wbwLang={activeWbwLang}
                  wbwLoading={wbwLoading}
                  verseWords={wbwData?.verses[ayahNum]}
                  selectedWordIndex={
                    selectedWordModal?.ayahNumber === ayahNum
                      ? selectedWordModal.wordIndex
                      : null
                  }
                  tafhimEntry={tafhimEntryByAyah.get(ayahNum) ?? null}
                  arabicSize={arabicSize}
                  banglaSize={readingPrefs.banglaSize}
                  englishSize={readingPrefs.englishSize}
                  arabicFontStack={arabicFontStack}
                  banglaFontStack={banglaFontStack}
                  bnLineHeight={bnLineHeight}
                  enLineHeight={enLineHeight}
                  arLineHeight={arLineHeight}
                  noteStyle={noteStyle}
                  inlineNote={activeInlineNote[ayahNum]}
                  bnApiState={activeBnApiTafsir[ayahNum]}
                  enApiState={activeEnTafsir[ayahNum]}
                  arApiState={activeArTafsir[ayahNum]}
                  extraIdState={activeExtraTafsir[`id:${ayahNum}`]}
                  extraRuState={activeExtraTafsir[`ru:${ayahNum}`]}
                  extraUrState={activeExtraTafsir[`ur:${ayahNum}`]}
                  bnTafsirSourceId={bnTafsirSourceId}
                  enTafsirSourceId={enTafsirSourceId}
                  arTafsirSourceId={arTafsirSourceId}
                  idTafsirSourceId={idTafsirSourceId}
                  ruTafsirSourceId={ruTafsirSourceId}
                  urTafsirSourceId={urTafsirSourceId}
                  selectedTranslationIds={selectedTranslationIds}
                  extraTranslationsForAyah={extraTranslationsByAyah.get(ayahNum)}
                  copiedForThisAyah={Boolean(copiedId?.startsWith(`${ayahNum}:`))}
                  isShared={sharedId === ayahNum}
                  isCopyMenuOpen={copyMenuAyah === ayahNum}
                  isMoreTafsirOpen={moreTafsirMenuAyah === ayahNum}
                  actions={cardActions}
                />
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
            ref={popupNotePanelRef}
            data-nq-popup-note
            className={`relative z-10 w-full max-w-xl max-h-[86dvh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${cardClass}`}
          >
            <div className="bg-[#052e24] text-[#f0d99a] px-5 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[#f0d99a]/75 font-bengali">
                  বাংলা তাফসীর · তাফহীমুল কুরআন
                </p>
                <h3 className="font-bold text-base font-bengali truncate">
                  টীকা {toBnDigits(popupNote.marker)}
                  {popupNote.refLabel ? ` · ${toBnDigits(popupNote.refLabel)}` : ''}
                </h3>
              </div>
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
      {/* Mobile Ayah Action Bottom Sheet (•••) */}
      {actionMenuAyah && selectedSurah && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={uiLang === 'bn' ? 'আয়াত অ্যাকশন' : 'Ayah Actions'}
          className="fixed inset-0 z-[75] flex items-end md:items-center justify-center"
        >
          <button
            type="button"
            aria-label={uiLang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            onClick={() => setActionMenuAyah(null)}
            className="absolute inset-0 bg-black/45 cursor-pointer"
          />
          <div
            ref={actionSheetPanelRef}
            data-nq-action-sheet
            className="nq-sheet-up relative z-10 w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[var(--nq-bg)] border border-[var(--nq-border)] shadow-2xl overflow-hidden pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            <div className="px-5 py-4 bg-[var(--nq-sand)]/85 border-b border-[var(--nq-border)] flex items-center justify-between">
              <h3 className="text-base font-bold font-bengali text-[var(--nq-brand)]">
                {uiLang === 'bn'
                  ? `সূরা ${getSurahBnName(selectedSurah.number)} · ${toBnDigits(selectedSurah.number)}:${toBnDigits(actionMenuAyah.numberInSurah)}`
                  : `${selectedSurah.englishName} · ${selectedSurah.number}:${actionMenuAyah.numberInSurah}`}
              </h3>
              <button
                type="button"
                aria-label={uiLang === 'bn' ? 'বন্ধ করুন' : 'Close'}
                onClick={() => setActionMenuAyah(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--nq-sand-strong)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 grid grid-cols-2 gap-2 font-bengali text-sm">
              <button
                type="button"
                onClick={() => {
                  onPlayAyah(actionMenuAyah);
                  setActionMenuAyah(null);
                }}
                className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
              >
                <Play className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
                <span>{uiLang === 'bn' ? 'আয়াত শুনুন' : 'Play Ayah'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFullTafsirState({
                    ayahNumber: actionMenuAyah.numberInSurah,
                    lang: uiLang === 'en' ? 'en' : 'bn',
                    sourceId: uiLang === 'en' ? enTafsirSourceId : bnTafsirSourceId,
                  });
                  setActionMenuAyah(null);
                }}
                className="col-span-2 min-h-[46px] px-3.5 rounded-2xl border border-[#d6b36a]/45 bg-[#052e24] text-[#f0d99a] flex items-center justify-center gap-2 font-bold cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{uiLang === 'bn' ? 'পূর্ণ তাফসীর পাঠক খুলুন' : 'Open Full Tafsir Reader'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleToggleBnRef(actionMenuAyah.numberInSurah);
                  setActionMenuAyah(null);
                }}
                className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
              >
                <span className="text-xs font-bold text-[var(--nq-brand)] shrink-0">BN</span>
                <span>{uiLang === 'bn' ? 'বাংলা তাফসীর' : 'Bangla Tafsir'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleToggleEnRef(actionMenuAyah.numberInSurah);
                  setActionMenuAyah(null);
                }}
                className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
              >
                <span className="text-xs font-bold text-[var(--nq-brand)] shrink-0">EN</span>
                <span>{uiLang === 'bn' ? 'ইংরেজি তাফসীর' : 'English Tafsir'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleToggleArTafsir(actionMenuAyah.numberInSurah);
                  setActionMenuAyah(null);
                }}
                className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
              >
                <span className="font-arabic text-base text-[var(--nq-brand)] shrink-0">تفسير</span>
                <span>{uiLang === 'bn' ? 'আরবি তাফসীর' : 'Arabic Tafsir'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleBookmark(selectedSurah, actionMenuAyah);
                  setActionMenuAyah(null);
                }}
                className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
              >
                <Bookmark className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
                <span>
                  {bookmarkedKeys.has(`${selectedSurah.number}:${actionMenuAyah.numberInSurah}`)
                    ? uiLang === 'bn'
                      ? 'বুকমার্ক সরান'
                      : 'Bookmarked'
                    : uiLang === 'bn'
                    ? 'বুকমার্ক'
                    : 'Bookmark'}
                </span>
              </button>

              {onTogglePin && (
                <button
                  type="button"
                  onClick={() => {
                    onTogglePin(selectedSurah, actionMenuAyah);
                    setActionMenuAyah(null);
                  }}
                  className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
                >
                  <Pin className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
                  <span>
                    {pinnedKeys?.has(`${selectedSurah.number}:${actionMenuAyah.numberInSurah}`)
                      ? uiLang === 'bn'
                        ? 'পিন সরান'
                        : 'Pinned'
                      : uiLang === 'bn'
                      ? 'পিন করুন'
                      : 'Pin Ayah'}
                  </span>
                </button>
              )}

              {onAddNote && (
                <button
                  type="button"
                  onClick={() => {
                    const targetAyah = actionMenuAyah;
                    setActionMenuAyah(null);
                    onAddNote(selectedSurah, targetAyah);
                  }}
                  className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
                >
                  <NotebookPen className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
                  <span>{uiLang === 'bn' ? 'নোট লিখুন' : 'Add Note'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  handleCopy(actionMenuAyah, 'all');
                  setActionMenuAyah(null);
                }}
                className="min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-sand)] hover:bg-[var(--nq-sand-strong)] flex items-center gap-2.5 font-semibold cursor-pointer"
              >
                <Copy className="w-4 h-4 text-[var(--nq-brand)] shrink-0" />
                <span>{uiLang === 'bn' ? 'আয়াত কপি' : 'Copy Ayah'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleShareAyah(actionMenuAyah);
                  setActionMenuAyah(null);
                }}
                className="col-span-2 min-h-[46px] px-3.5 rounded-2xl bg-[var(--nq-brand)] text-[var(--nq-brand-fg)] flex items-center justify-center gap-2 font-bold cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>{uiLang === 'bn' ? 'আয়াত শেয়ার করুন' : 'Share Ayah'}</span>
              </button>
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
            wbwLang={activeWbwLang}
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

      {/* Full Editorial Tafsir Reader Overlay (inspired by Quran.com) */}
      {fullTafsirState && selectedSurah && (
        <TafsirReaderView
          dark={dark}
          surah={selectedSurah}
          ayahs={ayahs}
          initialAyahNumber={fullTafsirState.ayahNumber}
          initialLang={fullTafsirState.lang}
          initialSourceId={fullTafsirState.sourceId}
          arabicFontStack={arabicFontStack}
          banglaFontStack={banglaFontStack}
          defaultArabicSize={arabicSize}
          defaultTextSize={uiLang === 'bn' ? readingPrefs.banglaSize : readingPrefs.englishSize}
          tajweed={tajweed}
          tafhimDataset={tafhimData}
          bookmarkedKeys={bookmarkedKeys}
          onToggleBookmark={onToggleBookmark}
          onSelectSourceId={(lang, nextId) => {
            if (lang === 'bn') setBnTafsirSourceId(nextId);
            else if (lang === 'en') setEnTafsirSourceId(nextId);
            else if (lang === 'ar') setArTafsirSourceId(nextId);
            else if (lang === 'id') setIdTafsirSourceId(nextId);
            else if (lang === 'ru') setRuTafsirSourceId(nextId);
            else if (lang === 'ur') setUrTafsirSourceId(nextId);
          }}
          onChangeAyah={(ayahNum) => {
            const el = ayahRefs.current[ayahNum];
            if (el) {
              el.scrollIntoView({ behavior: 'auto', block: 'center' });
            }
          }}
          onOpenOfflineCenter={onOpenOfflineCenter}
          onClose={() => setFullTafsirState(null)}
        />
      )}
    </div>
  );
}
