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
  Share2,
  SlidersHorizontal,
  Trash2,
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
import { fetchSurahWbw, type WbwSurahData } from '../lib/wordByWordApi';
import type { AyahItem, Bookmark as BookmarkType, SurahSummary, UiLang } from '../types';
import { AyahTafsirPanel } from './AyahTafsirPanel';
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
  onOpenOfflineCenter?: () => void;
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
  onOpenOfflineCenter,
  onBackToDirectory,
}: QuranReaderProps) {
  const [surahQuery, setSurahQuery] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'Meccan' | 'Medinan'>('all');
  const [showBangla, setShowBangla] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showTranslit, setShowTranslit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<number | null>(null);
  const [copyMenuAyah, setCopyMenuAyah] = useState<number | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [mobileSurahOpen, setMobileSurahOpen] = useState(false);

  // Offline Tafhimul Quran data for accurate Arabic, Bangla meaning, and inline footnote badges
  const [tafhimData, setTafhimData] = useState<TafhimDataset | null>(null);
  const [noteStyle, setNoteStyle] = useState<TafhimNoteStyle>(() => loadTafhimPrefs().noteStyle);
  const [tajweed, setTajweed] = useState<boolean>(() => loadTafhimPrefs().tajweed);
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
            error: 'তাফহীমুল কুরআন অফলাইন ডাটাবেস লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন অথবা অন্য তাফসীর নির্বাচন করুন।',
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
    setActiveBnApiTafsir({});
    setActiveEnTafsir({});
    setActiveArTafsir({});
    setActiveExtraTafsir({});
    setMoreTafsirMenuAyah(null);
    setPopupNote(null);
    setCopyMenuAyah(null);
    setSelectedWordModal(null);
  }, [selectedSurah?.number]);

  useEffect(() => {
    if (copyMenuAyah == null && moreTafsirMenuAyah == null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCopyMenuAyah(null);
        setMoreTafsirMenuAyah(null);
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
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [copyMenuAyah, moreTafsirMenuAyah]);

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
        <div className="max-w-[960px] xl:max-w-[1060px] xl:mx-auto space-y-5 lg:space-y-6">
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

                {/* Default Tafsir Sources (All 6 Languages · 29 Books) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-white/10">
                  <div className="space-y-1.5">
                    <label className="block font-semibold text-[#f0d99a] font-bengali">
                      {uiLang === 'bn' ? 'বাংলা তাফসীর (১০)' : 'Bengali Tafsir (10)'}
                    </label>
                    <select
                      value={bnTafsirSourceId}
                      onChange={(e) => handleChangeBnTafsirSource(e.target.value)}
                      className="w-full rounded-lg bg-[#101b17] border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#d6b36a] font-bengali"
                    >
                      {BN_TAFSIR_SOURCES.map((src) => (
                        <option key={src.id} value={src.id}>
                          {src.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block font-semibold text-[#f0d99a] font-bengali">
                      {uiLang === 'bn' ? 'আরবি তাফসীর (১০)' : 'Arabic Tafsir (10)'}
                    </label>
                    <select
                      value={arTafsirSourceId}
                      onChange={(e) => handleChangeArTafsirSource(e.target.value)}
                      className="w-full rounded-lg bg-[#101b17] border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#d6b36a] font-bengali"
                    >
                      {AR_TAFSIR_SOURCES.map((src) => (
                        <option key={src.id} value={src.id}>
                          {src.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block font-semibold text-[#f0d99a] font-bengali">
                      {uiLang === 'bn' ? 'ইংরেজি তাফসীর (৪)' : 'English Tafsir (4)'}
                    </label>
                    <select
                      value={enTafsirSourceId}
                      onChange={(e) => handleChangeEnTafsirSource(e.target.value)}
                      className="w-full rounded-lg bg-[#101b17] border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#d6b36a]"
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
                        <label className="block font-semibold text-[#f0d99a] font-bengali">
                          {uiLang === 'bn'
                            ? `${lMeta.labelBn} তাফসীর (${toBnDigits(list.length)})`
                            : `${lMeta.labelEn} Tafsir (${list.length})`}
                        </label>
                        <select
                          value={curVal}
                          onChange={(e) => handleChangeExtraTafsirSource(langCode, e.target.value)}
                          className="w-full rounded-lg bg-[#101b17] border border-white/20 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#d6b36a]"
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

                      <div className="relative" data-copy-menu-root>
                        <button
                          type="button"
                          onClick={() =>
                            setCopyMenuAyah((cur) =>
                              cur === ayah.numberInSurah ? null : ayah.numberInSurah
                            )
                          }
                          aria-expanded={copyMenuAyah === ayah.numberInSurah}
                          aria-label={uiLang === 'bn' ? 'কপি অপশন' : 'Copy options'}
                          title={uiLang === 'bn' ? 'কপি করুন (আরবি/বাংলা/ইংরেজি)' : 'Copy Arabic, Bengali, or English'}
                          className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                            dark ? 'hover:bg-white/10 opacity-75' : 'hover:bg-[#101b17]/8 opacity-75'
                          }`}
                        >
                          {copiedId?.startsWith(`${ayah.numberInSurah}:`) ? (
                            <Check className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        {copyMenuAyah === ayah.numberInSurah && (
                          <div
                            role="menu"
                            className={`absolute right-0 mt-1.5 z-30 w-44 rounded-xl border shadow-xl overflow-hidden py-1 text-xs ${
                              dark
                                ? 'bg-[#101b17] border-[#d6b36a]/30 text-[#f5f2ea]'
                                : 'bg-white border-[#052e24]/15 text-[#052e24]'
                            }`}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleCopy(ayah, 'all')}
                              className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-medium font-bengali"
                            >
                              {uiLang === 'bn' ? 'সম্পূর্ণ আয়াত কপি' : 'Copy Full Ayah'}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleCopy(ayah, 'ar')}
                              className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-bengali"
                            >
                              {uiLang === 'bn' ? 'শুধু আরবি কপি' : 'Copy Arabic'}
                            </button>
                            {showBangla && (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handleCopy(ayah, 'bn')}
                                className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-bengali"
                              >
                                {uiLang === 'bn' ? 'শুধু বাংলা কপি' : 'Copy Bengali'}
                              </button>
                            )}
                            {showEnglish && ayah.english && (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handleCopy(ayah, 'en')}
                                className="w-full px-3 py-2 text-left hover:bg-[#d6b36a]/15 cursor-pointer font-bengali"
                              >
                                {uiLang === 'bn' ? 'শুধু ইংরেজি কপি' : 'Copy English'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleShareAyah(ayah)}
                        aria-label={uiLang === 'bn' ? 'আয়াত শেয়ার করুন' : 'Share Ayah'}
                        title={uiLang === 'bn' ? 'আয়াত শেয়ার করুন' : 'Share Ayah'}
                        className={`w-10 h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                          dark ? 'hover:bg-white/10 opacity-75' : 'hover:bg-[#101b17]/8 opacity-75'
                        }`}
                      >
                        {sharedId === ayah.numberInSurah ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleArTafsir(ayah.numberInSurah)}
                        aria-expanded={Boolean(activeArTafsir[ayah.numberInSurah])}
                        aria-label={uiLang === 'bn' ? 'আরবি তাফসীর খুলুন' : 'Open Arabic Tafsir'}
                        title={uiLang === 'bn' ? 'আরবি তাফসীর (১০টি গ্রন্থ)' : 'Arabic Tafsir (10 books)'}
                        className={`h-9 px-2 rounded-xl border text-[11px] font-bold font-arabic transition cursor-pointer ${
                          activeArTafsir[ayah.numberInSurah]
                            ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                            : dark
                            ? 'border-white/15 hover:bg-white/10 text-[#f0d99a]'
                            : 'border-[#052e24]/15 hover:bg-[#052e24]/8 text-[#0b4635]'
                        }`}
                      >
                        تفسير
                      </button>

                      <div className="relative" data-more-tafsir-root>
                        <button
                          type="button"
                          onClick={() =>
                            setMoreTafsirMenuAyah((prev) =>
                              prev === ayah.numberInSurah ? null : ayah.numberInSurah
                            )
                          }
                          aria-expanded={moreTafsirMenuAyah === ayah.numberInSurah}
                          aria-label={
                            uiLang === 'bn'
                              ? 'অন্যান্য ভাষার তাফসীর (ইন্দোনেশিয়ান, রাশিয়ান, উর্দু)'
                              : 'More Tafsir languages (ID, RU, UR)'
                          }
                          title={
                            uiLang === 'bn'
                              ? 'আরও তাফসীর (ID · RU · UR)'
                              : 'More Tafsirs (ID · RU · UR)'
                          }
                          className={`h-9 px-2 rounded-xl border text-[10px] font-bold transition cursor-pointer ${
                            activeExtraTafsir[`id:${ayah.numberInSurah}`] ||
                            activeExtraTafsir[`ru:${ayah.numberInSurah}`] ||
                            activeExtraTafsir[`ur:${ayah.numberInSurah}`] ||
                            moreTafsirMenuAyah === ayah.numberInSurah
                              ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a]'
                              : dark
                              ? 'border-white/15 hover:bg-white/10 text-[#f0d99a]'
                              : 'border-[#052e24]/15 hover:bg-[#052e24]/8 text-[#0b4635]'
                          }`}
                        >
                          +ID/UR
                        </button>
                        {moreTafsirMenuAyah === ayah.numberInSurah && (
                          <div
                            className={`absolute right-0 top-10 z-30 min-w-[170px] rounded-xl border shadow-xl p-1.5 space-y-1 font-bengali ${
                              dark
                                ? 'bg-[#0b1612] border-[#d6b36a]/35 text-[#f5f2ea]'
                                : 'bg-white border-[#052e24]/15 text-[#052e24]'
                            }`}
                          >
                            {(['id', 'ru', 'ur'] as const).map((lc) => {
                              const isOpen = Boolean(
                                activeExtraTafsir[`${lc}:${ayah.numberInSurah}`]
                              );
                              const lMeta = TAFSIR_LANG_META[lc];
                              return (
                                <button
                                  key={lc}
                                  type="button"
                                  onClick={() => handleToggleExtraTafsir(lc, ayah.numberInSurah)}
                                  className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition ${
                                    isOpen
                                      ? 'bg-[#052e24] text-[#f0d99a]'
                                      : dark
                                      ? 'hover:bg-white/10'
                                      : 'hover:bg-[#f8f6f0]'
                                  }`}
                                >
                                  <span>
                                    {uiLang === 'bn' ? lMeta.labelBn : lMeta.labelEn}
                                  </span>
                                  <span className="text-[10px] opacity-75">
                                    {lMeta.badge}
                                    {isOpen ? ' ✓' : ''}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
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

                  {/* Bangla translation (অর্থ) with clickable Tafhim footnote circles + BN Ayah Tafsir trigger */}
                  {showBangla && (() => {
                    const tv = getTafhimEntryForAyah(ayah.numberInSurah);
                    const inlineNote = activeInlineNote[ayah.numberInSurah];
                    const bnApiState = activeBnApiTafsir[ayah.numberInSurah];
                    const isBnPanelOpen = Boolean(inlineNote || bnApiState);
                    const bnRefLabel = selectedSurah
                      ? toBnDigits(`${selectedSurah.number}:${ayah.numberInSurah}`)
                      : toBnDigits(ayah.numberInSurah);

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
                              const hasNote = hasTafhimCommentary(html);
                              const displayMarker = marker || '*';
                              const isActive =
                                !!inlineNote &&
                                inlineNote.marker === displayMarker &&
                                inlineNote.html === html;
                              return (
                                <React.Fragment key={`${ayah.numberInSurah}-s-${idx}`}>
                                  <span>{txt}</span>
                                  {hasNote && (
                                    <button
                                      type="button"
                                      aria-expanded={isActive}
                                      aria-label={`বাংলা তাফসীর টীকা ${displayMarker} (${bnRefLabel})`}
                                      title={`টীকা ${displayMarker} — বাংলা তাফসীর দেখুন`}
                                      onClick={() =>
                                        handleFootnoteClick(ayah.numberInSurah, {
                                          marker: displayMarker,
                                          clauseText: txt,
                                          html,
                                        })
                                      }
                                      className={`tafhim-badge border ${
                                        isActive
                                          ? 'bg-[#052e24] border-[#d6b36a] text-[#f0d99a] shadow-xs'
                                          : dark
                                          ? 'bg-[#d6b36a]/15 border-[#d6b36a]/65 text-[#f0d99a] hover:bg-[#d6b36a]/28'
                                          : 'bg-[#f8f3e4] border-[#c9a227] text-[#6d570f] hover:bg-[#efe4c3]'
                                      }`}
                                    >
                                      {displayMarker}
                                    </button>
                                  )}
                                  {idx < tv.segments.length - 1 ? ' ' : ''}
                                </React.Fragment>
                              );
                            })}
                            <button
                              type="button"
                              data-tafsir-bn-ref={`${selectedSurah?.number}:${ayah.numberInSurah}`}
                              aria-expanded={isBnPanelOpen}
                              aria-label={`বাংলা তাফসীর খুলুন: আয়াত ${bnRefLabel}`}
                              title={`বাংলা তাফসীর দেখুন (${bnRefLabel})`}
                              onClick={() => handleToggleBnRef(ayah.numberInSurah)}
                              className={`tafsir-ref-badge border font-bengali tabular-nums ${
                                isBnPanelOpen
                                  ? 'bg-[#052e24] border-[#052e24] text-[#f0d99a] shadow-xs'
                                  : dark
                                  ? 'bg-emerald-900/35 border-emerald-400/45 text-emerald-200 hover:bg-emerald-900/55'
                                  : 'bg-[#eef4f1] border-[#0b4635]/35 text-[#0b4635] hover:bg-[#dfece6]'
                              }`}
                            >
                              {bnRefLabel}
                            </button>
                          </div>
                        </div>
                      );
                    }
                    return ayah.bangla ? (
                      <div className="pb-3">
                        <p
                          style={{
                            fontFamily: banglaFontStack,
                            fontSize: `${readingPrefs.banglaSize}px`,
                            lineHeight: bnLineHeight,
                          }}
                          className={dark ? 'text-emerald-50/90' : 'text-[#052e24]'}
                        >
                          <span>{ayah.bangla}</span>
                          <button
                            type="button"
                            data-tafsir-bn-ref={`${selectedSurah?.number}:${ayah.numberInSurah}`}
                            aria-expanded={isBnPanelOpen}
                            aria-label={`বাংলা তাফসীর খুলুন: আয়াত ${bnRefLabel}`}
                            title={`বাংলা তাফসীর দেখুন (${bnRefLabel})`}
                            onClick={() => handleToggleBnRef(ayah.numberInSurah)}
                            className={`tafsir-ref-badge border font-bengali tabular-nums ${
                              isBnPanelOpen
                                ? 'bg-[#052e24] border-[#052e24] text-[#f0d99a] shadow-xs'
                                : dark
                                ? 'bg-emerald-900/35 border-emerald-400/45 text-emerald-200 hover:bg-emerald-900/55'
                                : 'bg-[#eef4f1] border-[#0b4635]/35 text-[#0b4635] hover:bg-[#dfece6]'
                            }`}
                          >
                            {bnRefLabel}
                          </button>
                        </p>
                      </div>
                    ) : null;
                  })()}

                  {/* English translation with distinct clickable English Tafsir Ayah reference */}
                  {showEnglish && ayah.english && (() => {
                    const enState = activeEnTafsir[ayah.numberInSurah];
                    const isEnOpen = Boolean(enState);
                    const enRefLabel = selectedSurah
                      ? `${selectedSurah.number}:${ayah.numberInSurah}`
                      : String(ayah.numberInSurah);
                    return (
                      <p
                        style={{
                          fontSize: `${readingPrefs.englishSize}px`,
                          lineHeight: enLineHeight,
                        }}
                        className={dark ? 'text-[#c2ccc4]' : 'text-[#052e24]/85'}
                      >
                        <span>{ayah.english}</span>
                        <button
                          type="button"
                          data-tafsir-en-ref={enRefLabel}
                          aria-expanded={isEnOpen}
                          aria-label={`Open English Tafsir for Ayah ${enRefLabel}`}
                          title={`Open English Tafsir (${enRefLabel})`}
                          onClick={() => handleToggleEnRef(ayah.numberInSurah)}
                          className={`tafsir-ref-badge border tabular-nums ${
                            isEnOpen
                              ? 'bg-[#8a6a1f] border-[#8a6a1f] text-white shadow-xs'
                              : dark
                              ? 'bg-[#d6b36a]/15 border-[#d6b36a]/55 text-[#f0d99a] hover:bg-[#d6b36a]/28'
                              : 'bg-[#f8f3e4] border-[#c9a227]/80 text-[#6d570f] hover:bg-[#efe4c3]'
                          }`}
                        >
                          {enRefLabel}
                        </button>
                      </p>
                    );
                  })()}

                  {/* Independent Expandable Multilingual Tafsir Panels (side-by-side on xl+ when both open) */}
                  {selectedSurah && (() => {
                    const bnInline = noteStyle === 'inline' ? activeInlineNote[ayah.numberInSurah] : undefined;
                    const bnApi = activeBnApiTafsir[ayah.numberInSurah];
                    const enApi = activeEnTafsir[ayah.numberInSurah];
                    const arApi = activeArTafsir[ayah.numberInSurah];
                    const extraPanels = (['id', 'ru', 'ur'] as const)
                      .map((lc) => ({
                        lang: lc,
                        state: activeExtraTafsir[`${lc}:${ayah.numberInSurah}`],
                      }))
                      .filter((x) => Boolean(x.state));
                    const hasBnPanel = Boolean(bnInline || bnApi);
                    const hasEnPanel = Boolean(enApi);
                    const hasArPanel = Boolean(arApi);
                    const openCount =
                      Number(hasBnPanel) +
                      Number(hasEnPanel) +
                      Number(hasArPanel) +
                      extraPanels.length;
                    if (openCount === 0) return null;
                    const bothOpen = openCount >= 2;
                    const bnMeta = getTafsirSourceMeta(bnTafsirSourceId);
                    const enMeta = getTafsirSourceMeta(enTafsirSourceId);
                    const arMeta = getTafsirSourceMeta(arTafsirSourceId);

                    return (
                      <div
                        className={`mt-4 grid gap-4 items-start ${
                          bothOpen ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {hasBnPanel && (
                          <AyahTafsirPanel
                            lang="bn"
                            dark={dark}
                            surahName={selectedSurah.englishName}
                            surahNumber={selectedSurah.number}
                            ayahNumber={ayah.numberInSurah}
                            verseRangeLabel={bnApi?.entry?.verseRangeLabel}
                            bookName={
                              bnApi?.entry?.bookName ||
                              bnMeta?.name ||
                              'তাফহীমুল কুরআন (অফলাইন)'
                            }
                            author={
                              bnApi?.entry?.author ||
                              bnMeta?.author ||
                              "সাইয়েদ আবুল আ'লা মওদুদী"
                            }
                            provider={
                              bnApi?.entry?.provider ||
                              bnMeta?.provider ||
                              'অফলাইন ডাটাবেস (Tafhimul Quran)'
                            }
                            markerLabel={bnInline?.marker || undefined}
                            clauseText={bnInline?.clauseText || undefined}
                            html={bnApi ? bnApi.entry?.html || '' : bnInline?.html || ''}
                            plainText={
                              bnApi
                                ? bnApi.entry?.plainText || ''
                                : stripHtmlToPlainText(bnInline?.html || '')
                            }
                            fontFamily={banglaFontStack}
                            baseFontSize={Math.max(14, readingPrefs.banglaSize - 1)}
                            loading={Boolean(bnApi?.loading || bnInline?.loading)}
                            error={bnApi?.error ?? bnInline?.error ?? null}
                            errorMessage={bnInline?.error ?? undefined}
                            unavailable={
                              bnApi
                                ? bnApi.entry?.status === 'unavailable'
                                : Boolean(
                                    bnInline &&
                                      !bnInline.loading &&
                                      !bnInline.error &&
                                      !hasTafhimCommentary(bnInline.html)
                                  )
                            }
                            unavailableMessage={
                              !bnApi
                                ? 'এই আয়াতে তাফহীমুল কুরআনে আলাদা কোনো টীকা নেই। নিচের যেকোনো যাচাইকৃত বাংলা তাফসীর থেকে ব্যাখ্যা পড়ুন:'
                                : undefined
                            }
                            availableSources={BN_TAFSIR_SOURCES}
                            selectedSourceId={bnTafsirSourceId}
                            fromOffline={
                              bnTafsirSourceId === 'bn-tafhim' || Boolean(bnApi?.entry?.fromOffline)
                            }
                            onOpenOfflineCenter={onOpenOfflineCenter}
                            onChangeSource={(nextId) =>
                              handleChangeBnTafsirSource(nextId, ayah.numberInSurah)
                            }
                            onRetry={() => {
                              if (bnTafsirSourceId === 'bn-tafhim') {
                                openTafhimCombinedForAyah(ayah.numberInSurah);
                              } else {
                                void loadExternalTafsir(
                                  'bn',
                                  bnTafsirSourceId,
                                  ayah.numberInSurah
                                );
                              }
                            }}
                            onClose={() => {
                              setActiveInlineNote((prev) => {
                                if (!prev[ayah.numberInSurah]) return prev;
                                const copy = { ...prev };
                                delete copy[ayah.numberInSurah];
                                return copy;
                              });
                              setActiveBnApiTafsir((prev) => {
                                if (!prev[ayah.numberInSurah]) return prev;
                                const copy = { ...prev };
                                delete copy[ayah.numberInSurah];
                                return copy;
                              });
                            }}
                          />
                        )}

                        {hasEnPanel && (
                          <AyahTafsirPanel
                            lang="en"
                            dark={dark}
                            surahName={selectedSurah.englishName}
                            surahNumber={selectedSurah.number}
                            ayahNumber={ayah.numberInSurah}
                            verseRangeLabel={enApi.entry?.verseRangeLabel}
                            bookName={
                              enApi.entry?.bookName ||
                              enMeta?.name ||
                              'Tafsir Ibn Kathir (Abridged)'
                            }
                            author={
                              enApi.entry?.author ||
                              enMeta?.author ||
                              'Hafiz Ibn Kathir'
                            }
                            provider={
                              enApi.entry?.provider ||
                              enMeta?.provider ||
                              'Quran.com API'
                            }
                            html={enApi.entry?.html || ''}
                            plainText={enApi.entry?.plainText || ''}
                            fontFamily="var(--font-sans)"
                            baseFontSize={Math.max(14, readingPrefs.englishSize - 1)}
                            loading={enApi.loading}
                            error={enApi.error ?? null}
                            unavailable={enApi.entry?.status === 'unavailable'}
                            availableSources={EN_TAFSIR_SOURCES}
                            selectedSourceId={enTafsirSourceId}
                            fromOffline={Boolean(enApi.entry?.fromOffline)}
                            onOpenOfflineCenter={onOpenOfflineCenter}
                            onChangeSource={(nextId) =>
                              handleChangeEnTafsirSource(nextId, ayah.numberInSurah)
                            }
                            onRetry={() =>
                              void loadExternalTafsir(
                                'en',
                                enTafsirSourceId,
                                ayah.numberInSurah
                              )
                            }
                            onClose={() =>
                              setActiveEnTafsir((prev) => {
                                const copy = { ...prev };
                                delete copy[ayah.numberInSurah];
                                return copy;
                              })
                            }
                          />
                        )}

                        {hasArPanel && arApi && (
                          <AyahTafsirPanel
                            lang="ar"
                            dark={dark}
                            surahName={selectedSurah.englishName}
                            surahNumber={selectedSurah.number}
                            ayahNumber={ayah.numberInSurah}
                            verseRangeLabel={arApi.entry?.verseRangeLabel}
                            bookName={
                              arApi.entry?.bookName ||
                              arMeta?.name ||
                              'التفسير الميسر — আল-মুয়াসসার'
                            }
                            author={
                              arApi.entry?.author ||
                              arMeta?.author ||
                              'مجمع الملك فهد'
                            }
                            provider={
                              arApi.entry?.provider ||
                              arMeta?.provider ||
                              'Tafsir API (jsDelivr)'
                            }
                            html={arApi.entry?.html || ''}
                            plainText={arApi.entry?.plainText || ''}
                            fontFamily={arabicFontStack}
                            baseFontSize={Math.max(16, readingPrefs.arabicSize - 6)}
                            loading={arApi.loading}
                            error={arApi.error ?? null}
                            unavailable={arApi.entry?.status === 'unavailable'}
                            availableSources={AR_TAFSIR_SOURCES}
                            selectedSourceId={arTafsirSourceId}
                            fromOffline={Boolean(arApi.entry?.fromOffline)}
                            onOpenOfflineCenter={onOpenOfflineCenter}
                            onChangeSource={(nextId) =>
                              handleChangeArTafsirSource(nextId, ayah.numberInSurah)
                            }
                            onRetry={() =>
                              void loadExternalTafsir(
                                'ar',
                                arTafsirSourceId,
                                ayah.numberInSurah
                              )
                            }
                              onClose={() =>
                                setActiveArTafsir((prev) => {
                                  const copy = { ...prev };
                                  delete copy[ayah.numberInSurah];
                                  return copy;
                                })
                              }
                            />
                          )}

                        {extraPanels.map(({ lang: lc, state }) => {
                          if (!state) return null;
                          const selectedId =
                            lc === 'id'
                              ? idTafsirSourceId
                              : lc === 'ru'
                              ? ruTafsirSourceId
                              : urTafsirSourceId;
                          const meta = getTafsirSourceMeta(selectedId);
                          const sources = getTafsirSourcesByLang(lc);
                          return (
                            <AyahTafsirPanel
                              key={`${lc}-${ayah.numberInSurah}`}
                              lang={lc}
                              dark={dark}
                              surahName={selectedSurah.englishName}
                              surahNumber={selectedSurah.number}
                              ayahNumber={ayah.numberInSurah}
                              verseRangeLabel={state.entry?.verseRangeLabel}
                              bookName={state.entry?.bookName || meta?.name || TAFSIR_LANG_META[lc].nativeLabel}
                              author={state.entry?.author || meta?.author || ''}
                              provider={state.entry?.provider || meta?.provider || 'QuranMazid'}
                              html={state.entry?.html || ''}
                              plainText={state.entry?.plainText || ''}
                              fontFamily={lc === 'ur' ? arabicFontStack : 'var(--font-sans)'}
                              baseFontSize={
                                lc === 'ur'
                                  ? Math.max(15, readingPrefs.arabicSize - 7)
                                  : Math.max(14, readingPrefs.englishSize - 1)
                              }
                              loading={state.loading}
                              error={state.error ?? null}
                              unavailable={state.entry?.status === 'unavailable'}
                              availableSources={sources}
                              selectedSourceId={selectedId}
                              fromOffline={Boolean(state.entry?.fromOffline)}
                              onOpenOfflineCenter={onOpenOfflineCenter}
                              onChangeSource={(nextId) =>
                                handleChangeExtraTafsirSource(lc, nextId, ayah.numberInSurah)
                              }
                              onRetry={() =>
                                void loadExternalTafsir(lc, selectedId, ayah.numberInSurah)
                              }
                              onClose={() =>
                                setActiveExtraTafsir((prev) => {
                                  const copy = { ...prev };
                                  delete copy[`${lc}:${ayah.numberInSurah}`];
                                  return copy;
                                })
                              }
                            />
                          );
                        })}
                      </div>
                    );
                  })()}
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
