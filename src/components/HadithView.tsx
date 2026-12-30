import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Hash,
  Home,
  Info,
  Layers,
  Loader2,
  Menu,
  MessageSquareText,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { apiUrl, detectBackendAvailable, markBackendUnavailable } from '../lib/apiBase';
import {
  fetchClientHadithMeta,
  getClientBookChapterHadiths,
  getClientSubjectChapterHadiths,
  searchClientHadiths,
} from '../lib/clientHadithStore';
import { toBnDigits } from '../lib/tafhimData';
import { registerBackHandler } from '../lib/backNavigation';
import type { UiLang } from '../types';
import { StandaloneHadithFallback } from './StandaloneHadithFallback';

interface HadithViewProps {
  uiLang: UiLang;
  dark: boolean;
  onOpenOfflineCenter?: () => void;
}

interface BookChapterMeta {
  n: number;
  name: string;
  first: number;
  last: number;
}

interface BookMeta {
  slug: string;
  bn: string;
  en: string;
  intro: string;
  total: number;
  chapters: BookChapterMeta[];
}

interface SubjectChapterMeta {
  n: number;
  name: string;
  count: number;
}

interface SubjectMeta {
  slug: string;
  bn: string;
  en: string;
  total: number;
  chapters: SubjectChapterMeta[];
}

interface HadithRecord {
  bookSlug: string;
  bookBn: string;
  bookEn: string;
  number: number;
  displayNumber?: string;
  arabic: string;
  narrator: string;
  bangla: string;
  grade: string;
  reference: string;
  explanation: string;
  sectionKey: string;
  section?: {
    label: string;
    title: string;
    prefaceArabic: string;
    prefaceBangla: string;
  };
}

interface SavedHadithBookmark {
  key: string; // `${bookSlug}:${number}`
  bookSlug: string;
  bookBn: string;
  number: number;
  displayNumber?: string;
  grade: string;
  narrator: string;
  bangla: string;
  arabic: string;
  reference: string;
}

type TopMode = 'books' | 'subjects' | 'bookmarks' | 'search';
type SidebarTab = 'primary' | 'chapters';

interface HadithMetaPayload {
  books: BookMeta[];
  subjects: SubjectMeta[];
  totalHadiths: number;
}

interface HadithFeedPayload {
  items: HadithRecord[];
  total: number;
  page: number;
  totalPages: number;
}

interface HadithSearchPayload {
  items: HadithRecord[];
  total: number;
}

const STORAGE_HADITH_BM = 'noorul_hadith_bookmarks_v1';
const STORAGE_HADITH_META = 'noorul_hadith_meta_v3';
const STORAGE_HADITH_FONT = 'noorul_hadith_font_sizes_v1';

function bnDigitsToAscii(s: string): string {
  const map: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return s.replace(/[০-৯]/g, (c) => map[c] ?? c);
}

const WEAK_BOOK_SLUGS = new Set([
  'dhaif-hadis-sirij',
  'miskate-dhaif-hadis',
  'ramadaner-durbol-hadis',
]);

function formatHadithNum(num: number, displayNumber?: string): string {
  if (displayNumber) return displayNumber;
  return toBnDigits(num);
}

function formatChapterRange(c: BookChapterMeta): string {
  if (c.n === 0 && c.first < 0 && c.last < 0) {
    return `${toBnDigits(c.first + 1000)} - ${toBnDigits(c.last + 1000)}`;
  }
  return `${toBnDigits(c.first)} - ${toBnDigits(c.last)}`;
}

// Module-level caches persist across tab switches for instant 0ms navigation
let cachedMetaMemory: HadithMetaPayload | null = null;
const feedMemoryCache = new Map<string, HadithFeedPayload>();
const searchMemoryCache = new Map<string, HadithSearchPayload>();
const inFlightFetches = new Map<string, Promise<unknown>>();

function readCachedMeta(): HadithMetaPayload | null {
  if (cachedMetaMemory) return cachedMetaMemory;
  try {
    const raw = localStorage.getItem(STORAGE_HADITH_META);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HadithMetaPayload;
    if (Array.isArray(parsed?.books) && parsed.books.length > 0) {
      cachedMetaMemory = parsed;
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedMeta(data: HadithMetaPayload): void {
  cachedMetaMemory = data;
  try {
    localStorage.setItem(STORAGE_HADITH_META, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

function fetchJsonDedup<T>(url: string): Promise<T> {
  const existing = inFlightFetches.get(url);
  if (existing) return existing as Promise<T>;
  const promise = fetch(url)
    .then((res) => {
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!ct.includes('application/json')) {
        if (ct.includes('text/html')) markBackendUnavailable();
        throw new Error('Expected JSON response');
      }
      return res.json() as Promise<T>;
    })
    .finally(() => {
      inFlightFetches.delete(url);
    });
  inFlightFetches.set(url, promise);
  return promise;
}

async function fetchHadithMetaCached(): Promise<HadithMetaPayload> {
  const cached = readCachedMeta();
  if (cached) return cached;

  const hasBackend = await detectBackendAvailable();
  if (hasBackend) {
    try {
      const data = await fetchJsonDedup<HadithMetaPayload>(apiUrl('/api/hadith/meta'));
      writeCachedMeta(data);
      return data;
    } catch {
      // Fall back to bundled static split data
    }
  }

  const staticMeta = await fetchClientHadithMeta();
  writeCachedMeta(staticMeta);
  return staticMeta;
}

function bookFeedKey(slug: string, chapterNo: number, page: number): string {
  return `book:${slug}:${chapterNo}:${page}`;
}

function subjectFeedKey(slug: string, chapterNo: number, page: number): string {
  return `subject:${slug}:${chapterNo}:${page}`;
}

async function fetchBookChapterCached(
  slug: string,
  chapterNo: number,
  page: number
): Promise<HadithFeedPayload> {
  const key = bookFeedKey(slug, chapterNo, page);
  const cached = feedMemoryCache.get(key);
  if (cached) return cached;

  const hasBackend = await detectBackendAvailable();
  if (hasBackend) {
    try {
      const url = apiUrl(`/api/hadith/book/${encodeURIComponent(slug)}/chapter/${chapterNo}?page=${page}&limit=30`);
      const data = await fetchJsonDedup<HadithFeedPayload>(url);
      feedMemoryCache.set(key, data);
      return data;
    } catch {
      // Fall back to per-book static bundle
    }
  }

  const staticData = await getClientBookChapterHadiths(slug, chapterNo, page, 30);
  feedMemoryCache.set(key, staticData);
  return staticData;
}

async function fetchSubjectChapterCached(
  slug: string,
  chapterNo: number,
  page: number
): Promise<HadithFeedPayload> {
  const key = subjectFeedKey(slug, chapterNo, page);
  const cached = feedMemoryCache.get(key);
  if (cached) return cached;

  const hasBackend = await detectBackendAvailable();
  if (hasBackend) {
    try {
      const url = apiUrl(`/api/hadith/subject/${encodeURIComponent(slug)}/chapter/${chapterNo}?page=${page}&limit=30`);
      const data = await fetchJsonDedup<HadithFeedPayload>(url);
      feedMemoryCache.set(key, data);
      return data;
    } catch {
      // Fall back to static subject index + book bundles
    }
  }

  const staticData = await getClientSubjectChapterHadiths(slug, chapterNo, page, 30);
  feedMemoryCache.set(key, staticData);
  return staticData;
}

/** Silently pre-warms metadata and Bukhari Chapter 1 so opening Hadith is instantaneous. */
export function prefetchHadithData(): void {
  fetchHadithMetaCached().catch(() => {});
  fetchBookChapterCached('bukhari', 1, 1).catch(() => {});
}

function pad2Bn(n: number): string {
  return toBnDigits(n < 10 ? `0${n}` : String(n));
}

function formatBnNum(n: number): string {
  return toBnDigits(n.toLocaleString('en-US'));
}

function loadBookmarks(): SavedHadithBookmark[] {
  try {
    const raw = localStorage.getItem(STORAGE_HADITH_BM);
    return raw ? (JSON.parse(raw) as SavedHadithBookmark[]) : [];
  } catch {
    return [];
  }
}

function saveBookmarks(list: SavedHadithBookmark[]): void {
  try {
    localStorage.setItem(STORAGE_HADITH_BM, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function getGradeBadgeClass(grade: string, dark: boolean): string {
  const g = grade || '';
  if (g.includes('সহিহ') || g.includes('সহীহ')) {
    return dark
      ? 'bg-[#6ee7b7] text-[#052e16] border-[#34d399]/60'
      : 'bg-[#15803d] text-white border-[#15803d]';
  }
  if (g.includes('হাসান')) {
    return dark
      ? 'bg-[#5eead4] text-[#042f2e] border-[#2dd4bf]/60'
      : 'bg-[#0f766e] text-white border-[#0f766e]';
  }
  if (g.includes('জাল') || g.includes('বাতিল')) {
    return dark
      ? 'bg-[#fca5a5] text-[#450a0a] border-[#f87171]/60'
      : 'bg-[#b91c1c] text-white border-[#b91c1c]';
  }
  if (g.includes('দুর্বল') || g.includes('মুনকার')) {
    return dark
      ? 'bg-[#fde68a] text-[#451a03] border-[#fbbf24]/60'
      : 'bg-[#b45309] text-white border-[#b45309]';
  }
  return dark
    ? 'bg-white/10 text-[#f5f2ea] border-white/15'
    : 'bg-[#e7e5e4] text-[#292524] border-[#d6d3d1]';
}

export function HadithView({ uiLang, dark, onOpenOfflineCenter }: HadithViewProps) {
  const initialMeta = readCachedMeta();
  const initialBukhari = feedMemoryCache.get(bookFeedKey('bukhari', 1, 1)) ?? null;

  const [books, setBooks] = useState<BookMeta[]>(initialMeta?.books ?? []);
  const [subjects, setSubjects] = useState<SubjectMeta[]>(initialMeta?.subjects ?? []);
  const [totalHadiths, setTotalHadiths] = useState(initialMeta?.totalHadiths ?? 0);
  const [metaLoading, setMetaLoading] = useState(!initialMeta);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [mode, setMode] = useState<TopMode>('books');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('chapters');
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [sidebarCollapsedDesktop, setSidebarCollapsedDesktop] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [chapterTableQuery, setChapterTableQuery] = useState('');

  // Book reading state
  const [selectedBookSlug, setSelectedBookSlug] = useState<string>('bukhari');
  const [selectedBookChapter, setSelectedBookChapter] = useState<number>(1);
  const [showBooksOverview, setShowBooksOverview] = useState(false);
  const [booksOverviewQuery, setBooksOverviewQuery] = useState('');
  const [showBookIntro, setShowBookIntro] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Subject reading state
  const [selectedSubjectSlug, setSelectedSubjectSlug] = useState<string>('salah');
  const [selectedSubjectChapter, setSelectedSubjectChapter] = useState<number | null>(null);

  // Active feed
  const [items, setItems] = useState<HadithRecord[]>(initialBukhari?.items ?? []);
  const [feedTotal, setFeedTotal] = useState(initialBukhari?.total ?? 0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialBukhari?.totalPages ?? 1);
  const [feedLoading, setFeedLoading] = useState(!initialBukhari);
  const [feedError, setFeedError] = useState<string | null>(null);

  // Search state
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchBookScope, setSearchBookScope] = useState<string>('all');
  const [searchSubmitted, setSearchSubmitted] = useState('');
  const [searchResults, setSearchResults] = useState<HadithRecord[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchLoading, setSearchLoading] = useState(false);

  // Display & Jump state
  const [arabicSize, setArabicSize] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HADITH_FONT);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.arabic === 'number') return parsed.arabic;
      }
    } catch {}
    return 26;
  });
  const [banglaSize, setBanglaSize] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HADITH_FONT);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.bangla === 'number') return parsed.bangla;
      }
    } catch {}
    return 16.5;
  });
  const [showFontControl, setShowFontControl] = useState(false);
  const [jumpHadithInput, setJumpHadithInput] = useState('');
  const [jumpMessage, setJumpMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [expandedExpl, setExpandedExpl] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<SavedHadithBookmark[]>(() => loadBookmarks());

  // Back handler for mobile sidebar
  useEffect(() => {
    if (!sidebarOpenMobile) return;
    return registerBackHandler(() => {
      setSidebarOpenMobile(false);
      return true;
    }, 20);
  }, [sidebarOpenMobile]);

  // Back handler for Books Overview modal
  useEffect(() => {
    if (!showBooksOverview) return;
    return registerBackHandler(() => {
      setShowBooksOverview(false);
      return true;
    }, 20);
  }, [showBooksOverview]);

  // Back handler for Book Intro modal
  useEffect(() => {
    if (!showBookIntro) return;
    return registerBackHandler(() => {
      setShowBookIntro(false);
      return true;
    }, 20);
  }, [showBookIntro]);

  // Back handler when viewing a specific Subject Chapter
  useEffect(() => {
    if (selectedSubjectChapter === null) return;
    return registerBackHandler(() => {
      setSelectedSubjectChapter(null);
      return true;
    }, 15);
  }, [selectedSubjectChapter]);

  const activeBook = useMemo(
    () => books.find((b) => b.slug === selectedBookSlug) ?? books[0] ?? null,
    [books, selectedBookSlug]
  );
  const activeBookChapterMeta = useMemo(
    () =>
      activeBook?.chapters.find((c) => c.n === selectedBookChapter) ??
      activeBook?.chapters[0] ??
      null,
    [activeBook, selectedBookChapter]
  );

  const activeSubject = useMemo(
    () => subjects.find((s) => s.slug === selectedSubjectSlug) ?? subjects[0] ?? null,
    [subjects, selectedSubjectSlug]
  );
  const activeSubjectChapterMeta = useMemo(
    () =>
      selectedSubjectChapter !== null
        ? activeSubject?.chapters.find((c) => c.n === selectedSubjectChapter) ?? null
        : null,
    [activeSubject, selectedSubjectChapter]
  );

  const bookmarkKeys = useMemo(() => new Set(bookmarks.map((b) => b.key)), [bookmarks]);

  // Load metadata (15 books + 42 subjects) AND prefetch Bukhari Ch.1 in parallel
  useEffect(() => {
    let active = true;
    const cached = readCachedMeta();
    if (cached) {
      setBooks(cached.books);
      setSubjects(cached.subjects);
      setTotalHadiths(cached.totalHadiths);
      setMetaLoading(false);
    } else {
      setMetaLoading(true);
      setMetaError(null);
      // Fire default chapter fetch in parallel so there is no sequential waterfall
      fetchBookChapterCached('bukhari', 1, 1).catch(() => {});
      fetchHadithMetaCached()
        .then((data) => {
          if (!active) return;
          setBooks(data.books ?? []);
          setSubjects(data.subjects ?? []);
          setTotalHadiths(data.totalHadiths ?? 0);
          if (data.books?.length && !data.books.some((b) => b.slug === selectedBookSlug)) {
            setSelectedBookSlug(data.books[0].slug);
          }
          if (data.subjects?.length && !data.subjects.some((s) => s.slug === selectedSubjectSlug)) {
            setSelectedSubjectSlug(data.subjects[0].slug);
          }
        })
        .catch(() => {
          if (!active) return;
          setMetaError(
            uiLang === 'bn'
              ? 'হাদিস ডেটাবেস লোড করা যায়নি। অনুগ্রহ করে পৃষ্ঠাটি রিলোড করুন।'
              : 'Could not load Hadith database. Please reload.'
          );
        })
        .finally(() => {
          if (active) setMetaLoading(false);
        });
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load book chapter hadiths (instant on cache hit + prefetch next page/chapter)
  useEffect(() => {
    if (mode !== 'books' || showBooksOverview) return;
    const slug = activeBook?.slug ?? selectedBookSlug;
    const chapterNo = activeBookChapterMeta?.n ?? selectedBookChapter;
    if (!slug || chapterNo === null || chapterNo === undefined) return;

    const key = bookFeedKey(slug, chapterNo, page);
    const cached = feedMemoryCache.get(key);
    let active = true;

    const prefetchNeighbors = (data: HadithFeedPayload) => {
      if (page < data.totalPages) {
        fetchBookChapterCached(slug, chapterNo, page + 1).catch(() => {});
      } else if (activeBook?.chapters) {
        const nextIdx = activeBook.chapters.findIndex((c) => c.n === chapterNo) + 1;
        const nextCh = activeBook.chapters[nextIdx];
        if (nextCh) {
          fetchBookChapterCached(slug, nextCh.n, 1).catch(() => {});
        }
      }
    };

    if (cached) {
      setItems(cached.items);
      setFeedTotal(cached.total);
      setTotalPages(cached.totalPages);
      setFeedError(null);
      setFeedLoading(false);
      prefetchNeighbors(cached);
      return;
    }

    setFeedLoading(true);
    setFeedError(null);
    fetchBookChapterCached(slug, chapterNo, page)
      .then((data) => {
        if (!active) return;
        setItems(data.items ?? []);
        setFeedTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        prefetchNeighbors(data);
      })
      .catch(() => {
        if (!active) return;
        setFeedError(
          uiLang === 'bn' ? 'এই অধ্যায়ের হাদিস লোড করা যায়নি।' : 'Failed to load chapter hadiths.'
        );
        setItems([]);
      })
      .finally(() => {
        if (active) setFeedLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, showBooksOverview, activeBook, activeBookChapterMeta, selectedBookSlug, selectedBookChapter, page, uiLang, reloadNonce]);

  // Load subject chapter hadiths when a sub-chapter is selected (instant on cache hit)
  useEffect(() => {
    if (mode !== 'subjects' || !activeSubject || selectedSubjectChapter === null) return;
    const key = subjectFeedKey(activeSubject.slug, selectedSubjectChapter, page);
    const cached = feedMemoryCache.get(key);
    let active = true;

    if (cached) {
      setItems(cached.items);
      setFeedTotal(cached.total);
      setTotalPages(cached.totalPages);
      setFeedError(null);
      setFeedLoading(false);
      if (page < cached.totalPages) {
        fetchSubjectChapterCached(activeSubject.slug, selectedSubjectChapter, page + 1).catch(() => {});
      }
      return;
    }

    setFeedLoading(true);
    setFeedError(null);
    fetchSubjectChapterCached(activeSubject.slug, selectedSubjectChapter, page)
      .then((data) => {
        if (!active) return;
        setItems(data.items ?? []);
        setFeedTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        if (page < data.totalPages) {
          fetchSubjectChapterCached(activeSubject.slug, selectedSubjectChapter, page + 1).catch(() => {});
        }
      })
      .catch(() => {
        if (!active) return;
        setFeedError(
          uiLang === 'bn' ? 'এই বিষয়ের হাদিস লোড করা যায়নি।' : 'Failed to load subject hadiths.'
        );
        setItems([]);
      })
      .finally(() => {
        if (active) setFeedLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, activeSubject, selectedSubjectChapter, page, uiLang, reloadNonce]);

  const runSearch = async (qRaw?: string, scopeRaw?: string) => {
    const q = (qRaw ?? globalQuery).trim();
    const scope = scopeRaw ?? searchBookScope;
    if (!q) return;
    setSearchSubmitted(q);
    setMode('search');

    const cacheKey = `${scope}:${q.toLowerCase()}`;
    const cached = searchMemoryCache.get(cacheKey);
    if (cached) {
      setSearchResults(cached.items);
      setSearchTotal(cached.total);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    try {
      let data: HadithSearchPayload | null = null;
      const hasBackend = await detectBackendAvailable();
      if (hasBackend) {
        try {
          data = await fetchJsonDedup<HadithSearchPayload>(
            apiUrl(`/api/hadith/search?q=${encodeURIComponent(q)}&book=${encodeURIComponent(scope)}&limit=40`)
          );
        } catch {
          data = null;
        }
      }
      if (!data) {
        data = await searchClientHadiths(q, scope, 40);
      }
      const result = { items: data.items ?? [], total: data.total ?? 0 };
      searchMemoryCache.set(cacheKey, result);
      setSearchResults(result.items);
      setSearchTotal(result.total);
    } catch {
      setSearchResults([]);
      setSearchTotal(0);
    } finally {
      setSearchLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    const existingTimer = (showToast as unknown as { timer?: number }).timer;
    if (existingTimer) window.clearTimeout(existingTimer);
    (showToast as unknown as { timer?: number }).timer = window.setTimeout(
      () => setToastMessage(null),
      2500
    );
  };

  const updateArabicSize = (delta: number) => {
    setArabicSize((curr: number) => {
      const next = Math.min(38, Math.max(20, curr + delta));
      try {
        localStorage.setItem(
          STORAGE_HADITH_FONT,
          JSON.stringify({ arabic: next, bangla: banglaSize })
        );
      } catch {}
      return next;
    });
  };

  const updateBanglaSize = (delta: number) => {
    setBanglaSize((curr: number) => {
      const next = Math.min(24, Math.max(14, curr + delta));
      try {
        localStorage.setItem(
          STORAGE_HADITH_FONT,
          JSON.stringify({ arabic: arabicSize, bangla: next })
        );
      } catch {}
      return next;
    });
  };

  const handleJumpToHadith = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = jumpHadithInput.trim();
    if (!raw || !activeBook) return;
    const asciiNum = Number(bnDigitsToAscii(raw));
    if (isNaN(asciiNum) || asciiNum <= 0) {
      setJumpMessage(uiLang === 'bn' ? 'সঠিক সংখ্যা লিখুন' : 'Enter valid number');
      window.setTimeout(() => setJumpMessage(null), 2500);
      return;
    }

    const targetChapter = activeBook.chapters.find((c) => {
      if (c.n === 0 && c.first < 0 && c.last < 0) {
        return asciiNum >= c.first + 1000 && asciiNum <= c.last + 1000;
      }
      return asciiNum >= c.first && asciiNum <= c.last;
    });

    if (!targetChapter) {
      setJumpMessage(
        uiLang === 'bn'
          ? `এই গ্রন্থে ১ থেকে ${toBnDigits(activeBook.total)} পর্যন্ত হাদিস রয়েছে`
          : `This book contains hadiths 1 to ${activeBook.total}`
      );
      window.setTimeout(() => setJumpMessage(null), 3000);
      return;
    }

    const firstNum = targetChapter.n === 0 && targetChapter.first < 0 ? targetChapter.first + 1000 : targetChapter.first;
    const offset = Math.max(0, asciiNum - firstNum);
    const targetPage = Math.floor(offset / 30) + 1;

    setSelectedBookChapter(targetChapter.n);
    setPage(targetPage);
    setJumpHadithInput('');
    setJumpMessage(null);
    showToast(
      uiLang === 'bn'
        ? `হাদিস নং ${toBnDigits(asciiNum)}-এ নিয়ে যাওয়া হচ্ছে...`
        : `Navigating to Hadith #${asciiNum}...`
    );

    window.setTimeout(() => {
      const el = document.getElementById(`hadith-${activeBook.slug}-${asciiNum}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 400);
  };

  const toggleBookmark = (h: HadithRecord) => {
    const key = `${h.bookSlug}:${h.number}`;
    setBookmarks((prev) => {
      const isRemoving = prev.some((b) => b.key === key);
      const next = isRemoving
        ? prev.filter((b) => b.key !== key)
        : [
            {
              key,
              bookSlug: h.bookSlug,
              bookBn: h.bookBn,
              number: h.number,
              ...(h.displayNumber ? { displayNumber: h.displayNumber } : {}),
              grade: h.grade,
              narrator: h.narrator,
              bangla: h.bangla,
              arabic: h.arabic,
              reference: h.reference,
            },
            ...prev,
          ];
      saveBookmarks(next);
      showToast(
        isRemoving
          ? (uiLang === 'bn' ? 'বুকমার্ক সরানো হয়েছে' : 'Bookmark removed')
          : (uiLang === 'bn' ? 'বুকমার্কে সংরক্ষিত হয়েছে' : 'Saved to bookmarks')
      );
      return next;
    });
  };

  const copyHadith = (h: HadithRecord) => {
    const key = `${h.bookSlug}:${h.number}`;
    const txt = [
      `[${h.bookBn} · হাদিস ${formatHadithNum(h.number, h.displayNumber)}${h.grade ? ` (${h.grade})` : ''}]`,
      h.arabic,
      h.narrator,
      h.bangla,
      h.reference ? `রেফারেন্স: ${h.reference}` : '',
      '— নূরুল কুরআন (Noorul Quran)',
    ]
      .filter(Boolean)
      .join('\n\n');
    navigator.clipboard?.writeText(txt).catch(() => {});
    setCopiedKey(key);
    showToast(uiLang === 'bn' ? 'হাদিস ক্লিপবোর্ডে কপি হয়েছে' : 'Hadith copied to clipboard');
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const shareHadith = async (h: HadithRecord) => {
    const title = `${h.bookBn} · হাদিস ${formatHadithNum(h.number, h.displayNumber)}`;
    const txt = [
      `[${title}${h.grade ? ` (${h.grade})` : ''}]`,
      h.arabic,
      h.narrator,
      h.bangla,
      h.reference ? `রেফারেন্স: ${h.reference}` : '',
      '— নূরুল কুরআন (Noorul Quran)',
    ]
      .filter(Boolean)
      .join('\n\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: txt,
        });
        return;
      } catch {
        // User cancelled or share dismissed
      }
    }
    copyHadith(h);
  };

  const filteredBooks = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.bn.toLowerCase().includes(q) ||
        b.en.toLowerCase().includes(q) ||
        b.slug.includes(q)
    );
  }, [books, sidebarQuery]);

  const filteredBookChapters = useMemo(() => {
    const list = activeBook?.chapters ?? [];
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.n).includes(q) ||
        toBnDigits(c.n).includes(q)
    );
  }, [activeBook, sidebarQuery]);

  const filteredSubjects = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) => s.bn.toLowerCase().includes(q) || s.en.toLowerCase().includes(q)
    );
  }, [subjects, sidebarQuery]);

  const filteredSubjectChapters = useMemo(() => {
    const list = activeSubject?.chapters ?? [];
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.n).includes(q) ||
        toBnDigits(c.n).includes(q)
    );
  }, [activeSubject, sidebarQuery]);

  const filteredSubjectTableChapters = useMemo(() => {
    const list = activeSubject?.chapters ?? [];
    const q = chapterTableQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.n).includes(q) ||
        toBnDigits(c.n).includes(q)
    );
  }, [activeSubject, chapterTableQuery]);

  const filteredOverviewBooks = useMemo(() => {
    const q = booksOverviewQuery.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.bn.toLowerCase().includes(q) ||
        b.en.toLowerCase().includes(q) ||
        b.slug.includes(q)
    );
  }, [books, booksOverviewQuery]);

  // Colors matching dark/light clean Noorul Quran theme
  const shellBg = dark ? 'bg-[#080f0d] text-[#f5f2ea]' : 'bg-[#f8f6f0] text-[#052e24]';
  const sideBg = dark ? 'bg-[#101b17] border-white/10' : 'bg-[#ffffff] border-black/8';
  const cardBg = dark ? 'bg-[#101b17] border-white/10' : 'bg-[#ffffff] border-black/8';
  const subtleBox = dark ? 'bg-[#080f0d] border-white/8 text-[#a8b3aa]' : 'bg-[#f8f6f0] border-black/8 text-[#444]';
  const activeItemBg = dark
    ? 'bg-[#080f0d] border-[#d6b36a]/40 text-[#f0d99a]'
    : 'bg-[#f8f6f0] border-[#d6b36a]/40 text-[#052e24]';

  const renderHadithCard = (h: HadithRecord, prevSectionKey?: string) => {
    const key = `${h.bookSlug}:${h.number}`;
    const isBm = bookmarkKeys.has(key);
    const isExplOpen = !!expandedExpl[key];
    const showSectionHeader =
      mode === 'books' && h.section && h.sectionKey && h.sectionKey !== prevSectionKey;

    return (
      <React.Fragment key={`${key}-${h.sectionKey}`}>
        {/* Bab / Section Header (Matches screenshot 1!) */}
        {showSectionHeader && h.section && (
          <div className="pt-4 pb-2 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#16a34a]/15 text-[#22c55e] flex items-center justify-center shrink-0 mt-0.5">
                <BookOpen className="w-4.5 h-4.5" />
              </div>
              <div className="space-y-0.5 font-bengali">
                {h.section.label && (
                  <p className={`text-sm font-medium ${dark ? 'text-[#a8b3aa]' : 'text-[#052e24]/70'}`}>
                    {h.section.label}
                  </p>
                )}
                {h.section.title && (
                  <h3 className={`text-[16px] sm:text-[17px] font-bold ${dark ? 'text-[#f5f2ea]' : 'text-[#052e24]'}`}>
                    {h.section.title}
                  </h3>
                )}
              </div>
            </div>

            {h.section.prefaceArabic && (
              <p
                dir="rtl"
                lang="ar"
                style={{ fontFamily: '"Scheherazade New", "Amiri Quran", "Amiri", serif', fontSynthesisWeight: 'none' }}
                className={`text-right text-[23px] sm:text-[26px] leading-[2.15] font-normal px-1 ${
                  dark ? 'text-[#b7c0b7]' : 'text-[#2c3b32]'
                }`}
              >
                {h.section.prefaceArabic}
              </p>
            )}

            {h.section.prefaceBangla && (
              <p
                className={`font-bengali text-[14.5px] sm:text-[15px] leading-relaxed px-1 ${
                  dark ? 'text-[#9aa59a]' : 'text-[#44544a]'
                }`}
              >
                {h.section.prefaceBangla}
              </p>
            )}
          </div>
        )}

        {/* Hadith Card */}
        <article
          id={`hadith-${h.bookSlug}-${h.number}`}
          className={`scroll-mt-24 rounded-2xl border p-5 sm:p-6 lg:p-7 space-y-5 shadow-xs transition-colors hover:border-[#d6b36a]/40 ${cardBg}`}
        >
          {/* Top bar: Book + Number on left | Grade badge + Bookmark + Copy + Share on right */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center flex-wrap gap-2 font-bengali">
              <BookOpen className="w-4 h-4 text-[#22c55e]" />
              <span className="text-[15px] font-bold text-[#22c55e]">
                {h.bookBn} · {formatHadithNum(h.number, h.displayNumber)}
              </span>
              {WEAK_BOOK_SLUGS.has(h.bookSlug) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  <AlertTriangle className="w-3 h-3" />
                  দুর্বল/জাল সংকলন
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {h.grade && (
                <span
                  className={`px-3 py-1 rounded-lg border text-xs font-bold font-bengali ${getGradeBadgeClass(
                    h.grade,
                    dark
                  )}`}
                >
                  {h.grade}
                </span>
              )}

              <button
                type="button"
                onClick={() => toggleBookmark(h)}
                aria-label={isBm ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                title={isBm ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                className={`w-9 h-9 sm:w-10 sm:h-10 xl:w-8 xl:h-8 rounded-xl xl:rounded-lg flex items-center justify-center transition cursor-pointer ${
                  isBm
                    ? 'text-[#22c55e]'
                    : dark
                    ? 'text-white/55 hover:text-white hover:bg-white/10'
                    : 'text-[#4b5e53] hover:bg-black/5'
                }`}
              >
                {isBm ? (
                  <BookmarkCheck className="w-4 h-4 fill-current" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => copyHadith(h)}
                aria-label="হাদিস কপি করুন"
                title="হাদিস কপি করুন"
                className={`w-9 h-9 sm:w-10 sm:h-10 xl:w-8 xl:h-8 rounded-xl xl:rounded-lg flex items-center justify-center transition cursor-pointer ${
                  dark
                    ? 'text-white/55 hover:text-white hover:bg-white/10'
                    : 'text-[#4b5e53] hover:bg-black/5'
                }`}
              >
                {copiedKey === key ? (
                  <Check className="w-4 h-4 text-[#22c55e]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => shareHadith(h)}
                aria-label={uiLang === 'bn' ? 'হাদিস শেয়ার করুন' : 'Share hadith'}
                title={uiLang === 'bn' ? 'হাদিস শেয়ার করুন' : 'Share hadith'}
                className={`w-9 h-9 sm:w-10 sm:h-10 xl:w-8 xl:h-8 rounded-xl xl:rounded-lg flex items-center justify-center transition cursor-pointer ${
                  dark
                    ? 'text-white/55 hover:text-white hover:bg-white/10'
                    : 'text-[#4b5e53] hover:bg-black/5'
                }`}
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Full vowelled Arabic text */}
          {h.arabic && (
            <p
              dir="rtl"
              lang="ar"
              style={{
                fontFamily: '"Scheherazade New", "Amiri Quran", "Amiri", serif',
                fontSize: `${arabicSize}px`,
                lineHeight: 2.25,
                letterSpacing: 0,
                fontSynthesisWeight: 'none',
                fontSynthesisStyle: 'none',
              }}
              className={`font-normal text-right select-text pb-4 border-b border-current/8 ${dark ? 'text-[#f5f2ea]' : 'text-[#052e24]'}`}
            >
              {h.arabic}
            </p>
          )}

          {/* Narrator line in emerald + Bangla translation */}
          <div className="space-y-2.5 font-bengali">
            {h.narrator && (
              <p className={`text-[15.5px] sm:text-[16px] font-bold ${dark ? 'text-[#f0d99a]' : 'text-[#0b4635]'}`}>
                {h.narrator}
              </p>
            )}
            <p
              style={{ fontSize: `${banglaSize}px` }}
              className={`leading-[1.9] whitespace-pre-line ${
                dark ? 'text-[#e5e7eb]' : 'text-[#1c2b22]'
              }`}
            >
              {h.bangla}
            </p>
          </div>

          {/* Reference / Takhrīj footer box (Matches screenshot 1!) */}
          {(h.reference || h.explanation) && (
            <div className="space-y-2.5">
              {h.reference && (
                <div
                  className={`rounded-xl border px-4 py-3 text-sm font-bengali leading-relaxed ${subtleBox}`}
                >
                  {h.reference}
                </div>
              )}

              {h.explanation && (
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedExpl((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold font-bengali px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                      isExplOpen
                        ? 'bg-[#16a34a] text-white border-[#16a34a]'
                        : dark
                        ? 'bg-white/5 text-emerald-300 border-white/10 hover:bg-white/10'
                        : 'bg-[#ebf5ee] text-[#15803d] border-[#15803d]/20 hover:bg-[#dcfce7]'
                    }`}
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    {isExplOpen ? 'ব্যাখ্যা বন্ধ করুন' : 'হাদিসের ব্যাখ্যা দেখুন'}
                  </button>

                  {isExplOpen && (
                    <div
                      className={`mt-2.5 rounded-xl border p-4 font-bengali text-[15px] leading-[1.85] whitespace-pre-line ${subtleBox}`}
                    >
                      {h.explanation}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </article>
      </React.Fragment>
    );
  };

  const renderSidebarContent = (showCloseBtn = false) => (
    <div className="flex flex-col h-full">
      {/* Top pill toggle inside sidebar (বই/অধ্যায় OR বিষয়/অধ্যায়) */}
      <div className="p-3.5 space-y-3 border-b border-current/8">
        {showCloseBtn && (
          <div className="flex items-center justify-between font-bengali">
            <span className="text-sm font-bold">
              {mode === 'subjects' ? 'বিষয়ভিত্তিক সূচি' : 'হাদিস সূচি'}
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpenMobile(false)}
              className={`p-1.5 rounded-lg border cursor-pointer ${
                dark ? 'border-white/15 bg-white/5' : 'border-[#052e24]/15 bg-[#f4f3ee]'
              }`}
              aria-label="Close directory"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div
          className={`grid grid-cols-2 p-1 rounded-full border ${
            dark ? 'bg-[#090c09] border-white/10' : 'bg-[#f1f2ee] border-[#052e24]/10'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setSidebarTab('primary');
              setSidebarQuery('');
            }}
            className={`py-1.5 rounded-full text-sm font-semibold font-bengali transition cursor-pointer ${
              sidebarTab === 'primary'
                ? dark
                  ? 'bg-[#1d221d] text-white shadow'
                  : 'bg-[#0f5132] text-white shadow'
                : 'opacity-65 hover:opacity-100'
            }`}
          >
            {mode === 'subjects' ? 'বিষয়' : 'বই'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSidebarTab('chapters');
              setSidebarQuery('');
            }}
            className={`py-1.5 rounded-full text-sm font-semibold font-bengali transition cursor-pointer ${
              sidebarTab === 'chapters'
                ? dark
                  ? 'bg-[#1d221d] text-white shadow'
                  : 'bg-[#0f5132] text-white shadow'
                : 'opacity-65 hover:opacity-100'
            }`}
          >
            অধ্যায়
          </button>
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
          <input
            type="text"
            value={sidebarQuery}
            onChange={(e) => setSidebarQuery(e.target.value)}
            placeholder={
              sidebarTab === 'primary'
                ? mode === 'subjects'
                  ? 'বিষয় সার্চ করুন'
                  : 'বই সার্চ করুন'
                : 'অধ্যায় সার্চ করুন'
            }
            className={`w-full pl-9 pr-3 py-2 rounded-full border text-sm font-bengali outline-none transition ${
              dark
                ? 'bg-[#090c09] border-white/10 focus:border-[#22c55e] text-white placeholder:text-white/40'
                : 'bg-[#f6f6f2] border-[#052e24]/12 focus:border-[#15803d] placeholder:text-[#4b5e53]/60'
            }`}
          />
        </div>
      </div>

      {/* Scrollable Directory List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 font-bengali">
        {mode !== 'subjects' && sidebarTab === 'primary' &&
          filteredBooks.map((b, idx) => {
            const active = b.slug === selectedBookSlug && mode === 'books';
            return (
              <button
                key={b.slug}
                type="button"
                onClick={() => {
                  setSelectedBookSlug(b.slug);
                  setSelectedBookChapter(b.chapters[0]?.n ?? 1);
                  setShowBooksOverview(false);
                  setPage(1);
                  setMode('books');
                  setSidebarTab('chapters');
                  setSidebarQuery('');
                  setShowBookIntro(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? activeItemBg
                    : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span
                  className={`w-9 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    active
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : dark
                      ? 'bg-white/10 text-white/75'
                      : 'bg-[#e7efe9] text-[#155d37]'
                  }`}
                >
                  {pad2Bn(idx + 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{b.bn}</p>
                  <p className="text-[11px] opacity-60 flex items-center gap-1.5">
                    <span>মোট হাদিস {formatBnNum(b.total)}</span>
                    {WEAK_BOOK_SLUGS.has(b.slug) && (
                      <span className="text-amber-600 dark:text-amber-400">· সতর্কতা</span>
                    )}
                  </p>
                </div>
              </button>
            );
          })}

        {mode !== 'subjects' && sidebarTab === 'chapters' &&
          filteredBookChapters.map((c) => {
            const active = c.n === selectedBookChapter && mode === 'books';
            return (
              <button
                key={c.n}
                type="button"
                onClick={() => {
                  setSelectedBookChapter(c.n);
                  setShowBooksOverview(false);
                  setPage(1);
                  setMode('books');
                  setSidebarOpenMobile(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? activeItemBg
                    : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span
                  className={`w-9 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    active
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : dark
                      ? 'bg-white/10 text-white/75'
                      : 'bg-[#e7efe9] text-[#155d37]'
                  }`}
                >
                  {toBnDigits(c.n)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{c.name}</p>
                  <p className="text-[11px] opacity-60">
                    হাদিস রেঞ্জ: {formatChapterRange(c)}
                  </p>
                </div>
              </button>
            );
          })}

        {mode === 'subjects' && sidebarTab === 'primary' &&
          filteredSubjects.map((s, idx) => {
            const active = s.slug === selectedSubjectSlug;
            return (
              <button
                key={s.slug}
                type="button"
                onClick={() => {
                  setSelectedSubjectSlug(s.slug);
                  setSelectedSubjectChapter(null);
                  setChapterTableQuery('');
                  setPage(1);
                  setSidebarOpenMobile(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? activeItemBg
                    : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span
                  className={`w-9 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    active
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : dark
                      ? 'bg-white/10 text-white/75'
                      : 'bg-[#e7efe9] text-[#155d37]'
                  }`}
                >
                  {pad2Bn(idx + 1)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{s.bn}</p>
                  <p className="text-[11px] opacity-60">
                    মোট হাদিস {formatBnNum(s.total)}
                  </p>
                </div>
              </button>
            );
          })}

        {mode === 'subjects' && sidebarTab === 'chapters' &&
          filteredSubjectChapters.map((c) => {
            const active = c.n === selectedSubjectChapter;
            return (
              <button
                key={c.n}
                type="button"
                onClick={() => {
                  setSelectedSubjectChapter(c.n);
                  setPage(1);
                  setSidebarOpenMobile(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? activeItemBg
                    : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span
                  className={`w-9 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    active
                      ? 'bg-[#22c55e] text-[#052e16]'
                      : dark
                      ? 'bg-white/10 text-white/75'
                      : 'bg-[#e7efe9] text-[#155d37]'
                  }`}
                >
                  {pad2Bn(c.n)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{c.name}</p>
                  <p className="text-[11px] opacity-60">
                    মোট হাদিস {toBnDigits(c.count)}
                  </p>
                </div>
              </button>
            );
          })}
      </div>
    </div>
  );

  if (metaLoading) {
    return (
      <div className={`rounded-2xl border p-14 flex flex-col items-center gap-3 ${cardBg}`}>
        <Loader2 className="w-8 h-8 animate-spin text-[#d6b36a]" />
        <p className="text-sm font-bengali opacity-75">
          {uiLang === 'bn' ? 'হাদিস লাইব্রেরি লোড হচ্ছে...' : 'Loading Hadith library...'}
        </p>
      </div>
    );
  }

  if (metaError) {
    return (
      <StandaloneHadithFallback
        uiLang={uiLang}
        dark={dark}
        onRetryBackend={() => window.location.reload()}
      />
    );
  }

  return (
    <div className={`-mx-3 sm:-mx-5 lg:-mx-6 xl:-mx-8 -my-5 sm:-my-7 lg:-my-8 min-h-[calc(100vh-4rem)] ${shellBg}`}>
      {/* Top Mode & Search Bar (clears portrait tablet 44px sub-nav cleanly) */}
      <div
        className={`sticky top-14 md:top-[6.75rem] lg:top-16 z-20 border-b backdrop-blur-md ${
          dark ? 'bg-[#080f0d]/95 border-[#d6b36a]/20' : 'bg-white/95 border-[#052e24]/10'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 xl:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap font-bengali">
            <button
              type="button"
              onClick={() => setSidebarOpenMobile(true)}
              className={`lg:hidden min-w-[44px] h-11 px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer text-xs font-semibold ${
                dark ? 'border-white/15 bg-white/5 text-[#f0d99a]' : 'border-[#052e24]/15 bg-[#f4f3ee] text-[#052e24]'
              }`}
              aria-label="Open directory"
            >
              <Menu className="w-4 h-4" />
              <span className="hidden sm:inline">{uiLang === 'bn' ? 'সূচি' : 'Index'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsedDesktop((v) => !v)}
              title={sidebarCollapsedDesktop ? 'সূচি দেখান' : 'সূচি লুকান'}
              className={`hidden lg:inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border text-xs font-semibold shrink-0 cursor-pointer transition ${
                dark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-[#f0d99a]' : 'border-[#052e24]/15 bg-[#f4f3ee] hover:bg-[#e7efe9] text-[#052e24]'
              }`}
              aria-label={sidebarCollapsedDesktop ? 'Show chapter sidebar' : 'Hide chapter sidebar'}
            >
              <Menu className="w-4 h-4" />
              <span className="hidden xl:inline">{sidebarCollapsedDesktop ? (uiLang === 'bn' ? 'সূচি দেখান' : 'Show Index') : (uiLang === 'bn' ? 'সূচি' : 'Index')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('books');
                setShowBooksOverview(true);
                setSidebarTab('primary');
                setPage(1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`inline-flex items-center gap-1.5 min-h-[40px] lg:min-h-[36px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                mode === 'books'
                  ? 'bg-[#16a34a] text-white'
                  : dark
                  ? 'bg-white/6 hover:bg-white/10 text-white/85'
                  : 'bg-[#eff3f0] hover:bg-[#e1ebe3] text-[#173a27]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              হাদিস গ্রন্থ ({toBnDigits(books.length)})
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('subjects');
                setSidebarTab('primary');
                setSelectedSubjectChapter(null);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 min-h-[40px] lg:min-h-[36px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                mode === 'subjects'
                  ? 'bg-[#16a34a] text-white'
                  : dark
                  ? 'bg-white/6 hover:bg-white/10 text-white/85'
                  : 'bg-[#eff3f0] hover:bg-[#e1ebe3] text-[#173a27]'
              }`}
            >
              <Layers className="w-4 h-4" />
              বিষয়ভিত্তিক ({toBnDigits(subjects.length)})
            </button>

            <button
              type="button"
              onClick={() => setMode('bookmarks')}
              className={`inline-flex items-center gap-1.5 min-h-[40px] lg:min-h-[36px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                mode === 'bookmarks'
                  ? 'bg-[#16a34a] text-white'
                  : dark
                  ? 'bg-white/6 hover:bg-white/10 text-white/85'
                  : 'bg-[#eff3f0] hover:bg-[#e1ebe3] text-[#173a27]'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              বুকমার্ক ({toBnDigits(bookmarks.length)})
            </button>
            {onOpenOfflineCenter && (
              <button
                type="button"
                onClick={onOpenOfflineCenter}
                title={uiLang === 'bn' ? 'সব হাদীস অফলাইনে সেভ করুন' : 'Save all Hadith offline'}
                className={`inline-flex items-center gap-1.5 min-h-[40px] lg:min-h-[36px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  dark
                    ? 'bg-[#d6b36a]/15 border-[#d6b36a]/40 text-[#f0d99a] hover:bg-[#d6b36a]/25'
                    : 'bg-[#f8f3e4] border-[#c9a227]/60 text-[#052e24] hover:bg-[#efe4c3]'
                }`}
              >
                <span>{uiLang === 'bn' ? 'অফলাইন সেভ' : 'Offline'}</span>
              </button>
            )}
          </div>

          {/* Search across all 52,856 hadiths */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
            className="flex items-center gap-1.5 w-full sm:w-auto"
          >
            <select
              value={searchBookScope}
              onChange={(e) => setSearchBookScope(e.target.value)}
              className={`hidden sm:block rounded-lg border px-2 py-1.5 text-xs font-bengali outline-none ${
                dark
                  ? 'bg-[#141914] border-white/12 text-white'
                  : 'bg-[#f4f3ee] border-[#052e24]/15 text-[#1a2e22]'
              }`}
            >
              <option value="all">সব গ্রন্থ</option>
              {books.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.bn}
                </option>
              ))}
            </select>
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-45" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={`সার্চ (${formatBnNum(totalHadiths)} হাদিস)...`}
                className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs sm:text-sm font-bengali outline-none ${
                  dark
                    ? 'bg-[#141914] border-white/12 focus:border-[#22c55e] text-white placeholder:text-white/40'
                    : 'bg-[#f4f3ee] border-[#052e24]/15 focus:border-[#15803d]'
                }`}
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] lg:min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#16a34a] text-white text-xs font-semibold font-bengali cursor-pointer shrink-0"
            >
              খুঁজুন
            </button>
          </form>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="max-w-[1440px] mx-auto flex items-start">
        {/* Landscape Tablet & Desktop Collapsible Sticky Sidebar */}
        {!sidebarCollapsedDesktop && (
          <aside
            className={`hidden lg:block w-[260px] xl:w-[310px] shrink-0 sticky top-[7.5rem] h-[calc(100vh-7.75rem)] border-r ${sideBg}`}
          >
            {renderSidebarContent()}
          </aside>
        )}

        {/* Mobile Drawer Sidebar */}
        {sidebarOpenMobile && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setSidebarOpenMobile(false)}
            />
            <aside className={`relative z-10 w-[85%] max-w-[320px] h-full border-r ${sideBg}`}>
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Right Main Content Column */}
        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 xl:px-10 py-6 pb-28">
          <div className="max-w-[900px] mx-auto space-y-5">
          {/* Breadcrumbs (Matches both screenshots!) */}
          <nav className="flex items-center gap-1.5 text-xs sm:text-sm font-bengali opacity-75 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setMode('books');
                setShowBooksOverview(true);
                setSidebarTab('primary');
                setPage(1);
              }}
              className="inline-flex items-center gap-1 text-[#22c55e] hover:underline cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              সব গ্রন্থ
            </button>
            <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            {mode === 'books' && !showBooksOverview && activeBook && (
              <>
                <button
                  type="button"
                  onClick={() => setSidebarTab('primary')}
                  className="hover:underline cursor-pointer"
                >
                  {activeBook.bn}
                </button>
                {activeBookChapterMeta && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                    <span className="font-semibold opacity-100">{activeBookChapterMeta.name}</span>
                  </>
                )}
              </>
            )}
            {mode === 'books' && showBooksOverview && (
              <span className="font-semibold opacity-100">
                হাদিস গ্রন্থ ({toBnDigits(books.length)})
              </span>
            )}
            {mode === 'subjects' && activeSubject && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedSubjectChapter(null)}
                  className="hover:underline cursor-pointer"
                >
                  বিষয়ভিত্তিক
                </button>
                <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                <button
                  type="button"
                  onClick={() => setSelectedSubjectChapter(null)}
                  className="hover:underline cursor-pointer"
                >
                  {activeSubject.bn}
                </button>
                {activeSubjectChapterMeta && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                    <span className="font-semibold opacity-100">
                      {activeSubjectChapterMeta.name}
                    </span>
                  </>
                )}
              </>
            )}
            {mode === 'bookmarks' && <span>সংরক্ষিত হাদিস</span>}
            {mode === 'search' && <span>অনুসন্ধান: “{searchSubmitted}”</span>}
          </nav>

          {/* ========== MODE: ALL HADITH BOOKS OVERVIEW (25 Books) ========== */}
          {mode === 'books' && showBooksOverview && (
            <div className="space-y-4 font-bengali">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold">
                    সকল হাদিস গ্রন্থ ({toBnDigits(books.length)})
                  </h2>
                  <p className="text-xs opacity-65 mt-0.5">
                    মোট সংরক্ষিত হাদিস {formatBnNum(totalHadiths)}টি
                  </p>
                </div>
                <div className="relative sm:w-64">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                  <input
                    type="text"
                    value={booksOverviewQuery}
                    onChange={(e) => setBooksOverviewQuery(e.target.value)}
                    placeholder="গ্রন্থ সার্চ করুন..."
                    className={`w-full pl-9 pr-3 py-2 rounded-full border text-sm outline-none ${
                      dark
                        ? 'bg-[#121612] border-white/12 focus:border-[#22c55e] text-white placeholder:text-white/40'
                        : 'bg-white border-[#052e24]/15 focus:border-[#15803d]'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {filteredOverviewBooks.map((b, idx) => {
                  const isWeak = WEAK_BOOK_SLUGS.has(b.slug);
                  return (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => {
                        setSelectedBookSlug(b.slug);
                        setSelectedBookChapter(b.chapters[0]?.n ?? 1);
                        setShowBooksOverview(false);
                        setSidebarTab('chapters');
                        setPage(1);
                        setShowBookIntro(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`group rounded-2xl border p-4 text-left transition cursor-pointer flex items-start gap-3.5 hover:border-[#22c55e]/60 ${cardBg}`}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                          isWeak
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : 'bg-[#16a34a]/15 text-[#22c55e]'
                        }`}
                      >
                        {pad2Bn(idx + 1)}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[15px] font-bold leading-snug group-hover:text-[#22c55e] transition">
                          {b.bn}
                        </p>
                        <p className="text-xs opacity-55 truncate">{b.en}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] opacity-75">
                          <span>হাদিস: {formatBnNum(b.total)}</span>
                          <span>·</span>
                          <span>অধ্যায়: {toBnDigits(b.chapters.length)}</span>
                        </div>
                        {isWeak && (
                          <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            <AlertTriangle className="w-3 h-3" />
                            দুর্বল/জাল হাদিস সংকলন
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              {filteredOverviewBooks.length === 0 && (
                <div className={`rounded-2xl border p-10 text-center opacity-70 ${cardBg}`}>
                  কোনো গ্রন্থ পাওয়া যায়নি।
                </div>
              )}
            </div>
          )}

          {/* ========== MODE: BOOKS READER ========== */}
          {mode === 'books' && !showBooksOverview && activeBook && activeBookChapterMeta && (
            <>
              {/* Chapter Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#16a34a]/15 text-[#22c55e] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="font-bengali">
                    <h2 className="text-lg sm:text-xl font-bold leading-snug">
                      {activeBookChapterMeta.name}
                    </h2>
                    <p className="text-xs opacity-65">
                      {activeBook.bn} · হাদিস {formatChapterRange(activeBookChapterMeta)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center flex-wrap gap-2">
                  {/* Quick Jump to Hadith # */}
                  <form onSubmit={handleJumpToHadith} className="relative flex items-center">
                    <div className={`flex items-center rounded-xl border px-2.5 py-1 text-xs ${subtleBox}`}>
                      <Hash className="w-3.5 h-3.5 opacity-50 mr-1 shrink-0" />
                      <input
                        type="text"
                        value={jumpHadithInput}
                        onChange={(e) => setJumpHadithInput(e.target.value)}
                        placeholder={uiLang === 'bn' ? 'হাদিস নং...' : 'Hadith #...'}
                        className="w-16 sm:w-20 bg-transparent text-xs font-bengali outline-none text-center placeholder:opacity-50"
                      />
                      <button
                        type="submit"
                        className="px-2 py-0.5 rounded-lg bg-[#16a34a] text-white text-[11px] font-semibold cursor-pointer hover:bg-[#15803d]"
                      >
                        {uiLang === 'bn' ? 'যান' : 'Go'}
                      </button>
                    </div>
                    {jumpMessage && (
                      <div className="absolute top-full mt-1.5 right-0 z-30 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-bengali bg-red-600 text-white shadow-lg animate-fade-in">
                        {jumpMessage}
                      </div>
                    )}
                  </form>

                  {/* Font Size Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setShowFontControl((v) => !v)}
                    title={uiLang === 'bn' ? 'ফন্ট সাইজ পরিবর্তন' : 'Change font sizes'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bengali font-medium cursor-pointer ${
                      showFontControl ? 'border-[#22c55e] text-[#22c55e]' : subtleBox
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{uiLang === 'bn' ? 'ফন্ট সাইজ' : 'Font Size'}</span>
                  </button>

                  {activeBook.intro && (
                    <button
                      type="button"
                      onClick={() => setShowBookIntro((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bengali font-medium cursor-pointer ${subtleBox}`}
                    >
                      <Info className="w-3.5 h-3.5" />
                      {showBookIntro ? 'পরিচিতি বন্ধ' : 'গ্রন্থ পরিচিতি'}
                    </button>
                  )}
                </div>
              </div>

              {/* Expandable Font Size Controls Bar */}
              {showFontControl && (
                <div className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 text-xs font-bengali ${cardBg}`}>
                  <div className="flex items-center gap-2">
                    <span className="opacity-75 font-semibold">আরবি ফন্ট:</span>
                    <button
                      type="button"
                      onClick={() => updateArabicSize(-2)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center font-bold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="tabular-nums px-1 font-semibold text-[#22c55e]">{arabicSize}px</span>
                    <button
                      type="button"
                      onClick={() => updateArabicSize(2)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center font-bold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="opacity-75 font-semibold">অনুবাদ ফন্ট:</span>
                    <button
                      type="button"
                      onClick={() => updateBanglaSize(-1)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center font-bold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="tabular-nums px-1 font-semibold text-[#22c55e]">{banglaSize}px</span>
                    <button
                      type="button"
                      onClick={() => updateBanglaSize(1)}
                      className="w-7 h-7 rounded-lg border flex items-center justify-center font-bold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {showBookIntro && activeBook.intro && (
                <div className={`rounded-2xl border p-4 sm:p-5 text-sm font-bengali leading-relaxed ${cardBg}`}>
                  {activeBook.intro}
                </div>
              )}

              {feedLoading && (
                <div className="space-y-4" aria-busy="true">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-5 sm:p-6 space-y-4 animate-pulse ${cardBg}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-32 rounded bg-[#22c55e]/20" />
                        <div className="h-6 w-20 rounded-lg bg-current/10" />
                      </div>
                      <div className="space-y-2.5">
                        <div className="h-5 w-full rounded bg-current/10" />
                        <div className="h-5 w-4/5 ml-auto rounded bg-current/10" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-4 w-44 rounded bg-[#22c55e]/15" />
                        <div className="h-4 w-full rounded bg-current/8" />
                        <div className="h-4 w-11/12 rounded bg-current/8" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {feedError && !feedLoading && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex flex-wrap items-center justify-between gap-3 text-sm font-bengali">
                  <span>{feedError}</span>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    আবার চেষ্টা করুন
                  </button>
                </div>
              )}

              {!feedLoading && !feedError && items.length === 0 && (
                <div className={`rounded-2xl border p-10 text-center text-sm font-bengali opacity-70 ${cardBg}`}>
                  এই অধ্যায়ে কোনো হাদিস পাওয়া যায়নি।
                </div>
              )}

              {!feedLoading && !feedError && items.length > 0 && (
                <div className="space-y-4">
                  {items.map((h, idx) =>
                    renderHadithCard(h, idx > 0 ? items[idx - 1].sectionKey : undefined)
                  )}
                </div>
              )}

              {/* Pagination */}
              {!feedLoading && totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 pt-2 font-bengali">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-sm font-medium disabled:opacity-35 cursor-pointer ${cardBg}`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    পূর্ববর্তী পাতা
                  </button>
                  <span className="text-xs opacity-70">
                    পাতা {toBnDigits(page)} / {toBnDigits(totalPages)} ({formatBnNum(feedTotal)} হাদিস)
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-sm font-medium disabled:opacity-35 cursor-pointer ${cardBg}`}
                  >
                    পরবর্তী পাতা
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}

          {/* ========== MODE: SUBJECT-WISE TABLE VIEW (Screenshot 2!) ========== */}
          {mode === 'subjects' && activeSubject && selectedSubjectChapter === null && (
            <div className="space-y-4 font-bengali">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold">
                    {activeSubject.bn} - সব অধ্যায়
                  </h2>
                  <p className="text-xs opacity-65 mt-0.5">
                    মোট হাদিস {formatBnNum(activeSubject.total)} · অধ্যায়{' '}
                    {toBnDigits(activeSubject.chapters.length)}টি
                  </p>
                </div>

                <div className="relative sm:w-64">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                  <input
                    type="text"
                    value={chapterTableQuery}
                    onChange={(e) => setChapterTableQuery(e.target.value)}
                    placeholder="অধ্যায় সার্চ করুন"
                    className={`w-full pl-9 pr-3 py-2 rounded-full border text-sm outline-none ${
                      dark
                        ? 'bg-[#121612] border-white/12 focus:border-[#22c55e] text-white placeholder:text-white/40'
                        : 'bg-white border-[#052e24]/15 focus:border-[#15803d]'
                    }`}
                  />
                </div>
              </div>

              <div className={`rounded-2xl border overflow-hidden shadow-xs ${cardBg}`}>
                <div
                  className={`grid grid-cols-12 px-3 sm:px-5 py-3 text-xs sm:text-sm font-bold ${
                    dark
                      ? 'bg-[#112412] text-[#4ade80]'
                      : 'bg-[#ebf5ee] text-[#15803d]'
                  }`}
                >
                  <span className="col-span-2 sm:col-span-2">ক্রমিক নং</span>
                  <span className="col-span-7 sm:col-span-8">অধ্যায়ের নাম</span>
                  <span className="col-span-3 sm:col-span-2 text-right">মোট হাদিস</span>
                </div>

                <div className={`divide-y ${dark ? 'divide-white/8' : 'divide-[#0b4635]/8'}`}>
                  {filteredSubjectTableChapters.map((c) => (
                    <button
                      key={c.n}
                      type="button"
                      onClick={() => {
                        setSelectedSubjectChapter(c.n);
                        setPage(1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full min-h-[48px] grid grid-cols-12 items-center px-3 sm:px-5 py-3.5 sm:py-4 text-left transition cursor-pointer ${
                        dark ? 'hover:bg-white/5' : 'hover:bg-[#f4faf5]'
                      }`}
                    >
                      <span className="col-span-2 sm:col-span-2 text-sm opacity-75">
                        {pad2Bn(c.n)}
                      </span>
                      <span
                        className={`col-span-7 sm:col-span-8 text-[15px] font-semibold pr-2 ${
                          dark ? 'text-[#86efac]' : 'text-[#155d37]'
                        }`}
                      >
                        {c.name}
                      </span>
                      <span className="col-span-3 sm:col-span-2 text-right text-sm font-medium opacity-80">
                        {pad2Bn(c.count)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========== MODE: SUBJECT-WISE CHAPTER HADITHS ========== */}
          {mode === 'subjects' && activeSubject && selectedSubjectChapter !== null && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 font-bengali">
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectChapter(null)}
                    className={`p-2 rounded-lg border cursor-pointer ${cardBg}`}
                    title="সব অধ্যায়ে ফিরে যান"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold">
                      {activeSubjectChapterMeta?.name ?? ''}
                    </h2>
                    <p className="text-xs opacity-65">
                      {activeSubject.bn} · মোট {toBnDigits(feedTotal)}টি হাদিস
                    </p>
                  </div>
                </div>
              </div>

              {feedLoading && (
                <div className="space-y-4" aria-busy="true">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-5 sm:p-6 space-y-4 animate-pulse ${cardBg}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-32 rounded bg-[#22c55e]/20" />
                        <div className="h-6 w-20 rounded-lg bg-current/10" />
                      </div>
                      <div className="space-y-2.5">
                        <div className="h-5 w-full rounded bg-current/10" />
                        <div className="h-5 w-4/5 ml-auto rounded bg-current/10" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-4 w-44 rounded bg-[#22c55e]/15" />
                        <div className="h-4 w-full rounded bg-current/8" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {feedError && !feedLoading && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 flex flex-wrap items-center justify-between gap-3 text-sm font-bengali">
                  <span>{feedError}</span>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16a34a] text-white text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    আবার চেষ্টা করুন
                  </button>
                </div>
              )}

              {!feedLoading && !feedError && items.length === 0 && (
                <div className={`rounded-2xl border p-10 text-center text-sm font-bengali opacity-70 ${cardBg}`}>
                  এই অধ্যায়ে কোনো হাদিস পাওয়া যায়নি।
                </div>
              )}

              {!feedLoading && !feedError && items.length > 0 && (
                <div className="space-y-4">{items.map((h) => renderHadithCard(h))}</div>
              )}

              {!feedLoading && totalPages > 1 && (
                <div className="flex items-center justify-between gap-3 pt-2 font-bengali">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-sm font-medium disabled:opacity-35 cursor-pointer ${cardBg}`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    পূর্ববর্তী পাতা
                  </button>
                  <span className="text-xs opacity-70">
                    পাতা {toBnDigits(page)} / {toBnDigits(totalPages)}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-sm font-medium disabled:opacity-35 cursor-pointer ${cardBg}`}
                  >
                    পরবর্তী পাতা
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ========== MODE: SEARCH RESULTS ========== */}
          {mode === 'search' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-bengali">
                <h2 className="text-lg font-bold">
                  “{searchSubmitted}” এর ফলাফল ({formatBnNum(searchTotal)}টি মিল)
                </h2>
                <button
                  type="button"
                  onClick={() => setMode('books')}
                  className="text-xs text-[#22c55e] hover:underline cursor-pointer"
                >
                  পাঠ্য পাতায় ফিরুন
                </button>
              </div>
              {searchLoading ? (
                <div className={`rounded-2xl border p-12 flex flex-col items-center gap-3 ${cardBg}`}>
                  <Loader2 className="w-7 h-7 animate-spin text-[#22c55e]" />
                  <p className="text-sm font-bengali opacity-70">অনুসন্ধান করা হচ্ছে...</p>
                </div>
              ) : searchResults.length === 0 ? (
                <div className={`rounded-2xl border p-10 text-center font-bengali opacity-70 ${cardBg}`}>
                  কোনো হাদিস পাওয়া যায়নি। ভিন্ন শব্দ বা হাদিস নম্বর দিয়ে চেষ্টা করুন।
                </div>
              ) : (
                <div className="space-y-4">{searchResults.map((h) => renderHadithCard(h))}</div>
              )}
            </div>
          )}

          {/* ========== MODE: BOOKMARKS ========== */}
          {mode === 'bookmarks' && (
            <div className="space-y-4 font-bengali">
              <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-[#22c55e]" />
                সংরক্ষিত হাদিস ({toBnDigits(bookmarks.length)})
              </h2>
              {bookmarks.length === 0 ? (
                <div className={`rounded-2xl border p-12 text-center opacity-70 ${cardBg}`}>
                  এখনও কোনো হাদিস বুকমার্ক করা হয়নি।
                </div>
              ) : (
                <div className="space-y-4">
                  {bookmarks.map((b) => (
                    <article key={b.key} className={`rounded-2xl border p-5 space-y-3 ${cardBg}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#22c55e]">
                          {b.bookBn} · {formatHadithNum(b.number, b.displayNumber)}
                        </span>
                        <div className="flex items-center gap-2">
                          {b.grade && (
                            <span
                              className={`px-2.5 py-0.5 rounded-lg border text-xs font-bold ${getGradeBadgeClass(
                                b.grade,
                                dark
                              )}`}
                            >
                              {b.grade}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const next = bookmarks.filter((x) => x.key !== b.key);
                              setBookmarks(next);
                              saveBookmarks(next);
                            }}
                            className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:text-red-500 cursor-pointer"
                            aria-label="Remove bookmark"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {b.arabic && (
                        <p
                          dir="rtl"
                          lang="ar"
                          style={{ fontFamily: '"Scheherazade New", "Amiri Quran", "Amiri", serif', fontSynthesisWeight: 'none' }}
                          className="text-2xl font-normal text-right leading-[2.15]"
                        >
                          {b.arabic}
                        </p>
                      )}
                      {b.narrator && (
                        <p className="text-sm font-bold text-[#22c55e]">{b.narrator}</p>
                      )}
                      <p className="text-[15px] leading-relaxed">{b.bangla}</p>
                      {b.reference && (
                        <div className={`rounded-lg border px-3 py-2 text-xs ${subtleBox}`}>
                          {b.reference}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
          </div>
        </main>
      </div>

      {/* Floating Action Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#052e24] text-[#f0d99a] border border-[#d6b36a]/40 px-4 py-2.5 rounded-full shadow-2xl text-xs sm:text-sm font-bengali flex items-center gap-2 pointer-events-none transition-all">
          <Check className="w-4 h-4 text-[#22c55e]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
